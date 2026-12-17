import { test, expect } from "bun:test";
import { readFileSync } from "node:fs";
import { confirmConnectionPayment } from "../src/lib/billing/asaas-connection.server";
import { createDonationCharge, existingDonationPix, verifiedDonation } from "../src/lib/donations/asaas.server";

const sql = readFileSync("drizzle/migrations/0018_donor_hall_sandbox.sql","utf8");
const service = readFileSync("src/lib/donations/service.server.ts","utf8");
const checkout = readFileSync("src/lib/donations.functions.ts","utf8");
const webhook = readFileSync("src/routes/api/public/webhooks/asaas.ts","utf8");

const donation = { id: "72dec7b9-f602-4d82-a5b7-f2f32c363fe1", external_customer_id: "cus_owner", amount_cents: 2500 };
const invoice = { id: "pay_fixture", customer: "cus_owner", value: 25, status: "PENDING", billingType: "PIX",
  externalReference: "donation:" + donation.id, dueDate: "2027-02-11", invoiceUrl: "https://www.asaas.com/i/test" };

test("one-time production Pix fails closed and reconciles only fetched, verified charges", async () => {
  const env = { ASAAS_CONNECTION_ENV:"production", ASAAS_CONNECTION_KEY:"fixture", LOVABLE_API_KEY:"fixture",
    ASAAS_LIVE_BILLING_ENABLED:"true", ASAAS_CONNECTION_WEBHOOK_TOKEN:"t".repeat(40), ASAAS_ENV:"sandbox" };
  const previous = Object.keys(env).map(key=>[key,process.env[key]] as const);
  const oldFetch=globalThis.fetch;
  const paths:string[]=[];
  let owner = true;
  let paid = false;
  const events: unknown[] = [];
  const db = {
    from(table: string) {
      expect(table).toBe("donations");
      const filters: Record<string,string> = {};
      return {
        select(){return this;}, eq(key:string,value:string){filters[key]=value;return this;},
        maybeSingle(){
          expect(filters).toEqual({id:donation.id,provider:"asaas_live",user_id:"owner"});
          return {data:owner ? {...donation,status:"pending",external_id:null} : null,error:null};
        }
      };
    },
    rpc(name:string, args:{p_event_id:string;p_payment:{status:string}}) {
      expect(name).toBe("apply_verified_donation");
      events.push(args);
      return { data:args.p_payment.status==="RECEIVED"?"confirmed":"pending",error:null };
    },
  } as unknown as Parameters<typeof existingDonationPix>[0];
  try {
    Object.assign(process.env,env);
    globalThis.fetch=(async(input:RequestInfo|URL,init?:RequestInit)=>{
      const url = new URL(String(input));
      expect(url.origin).toBe("https://connector-gateway.lovable.dev");
      paths.push(init?.method+" "+url.pathname);
      if(init?.method==="POST"){
        const body=JSON.parse(String(init.body));
        expect(body.billingType).toBe("PIX");
        expect(body.value).toBe(25);
        expect(body.externalReference).toBe(invoice.externalReference);
        expect(body.cycle).toBeUndefined();
        return Response.json(invoice);
      }
      if(url.pathname==="/asaas/payments"){
        expect(url.searchParams.get("externalReference")).toBe(invoice.externalReference);
        return Response.json({data:[{id:invoice.id}],hasMore:false});
      }
      if(url.pathname.endsWith("/pixQrCode"))return Response.json({
        payload:"000201TEST_ONLY_NOT_A_PAYABLE_PIX_CODE",
        encodedImage:"iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwC", expirationDate:"2099-12-31 12:00:00",
      });
      return Response.json({...invoice,status:paid?"RECEIVED":"PENDING"});
    }) as typeof fetch;
    process.env["ASAAS_LIVE_BILLING_ENABLED"]="false";
    await expect(createDonationCharge(donation)).rejects.toThrow();
    process.env["ASAAS_LIVE_BILLING_ENABLED"]="true";
    process.env["ASAAS_CONNECTION_ENV"]="sandbox";
    await expect(createDonationCharge(donation)).rejects.toThrow();
    process.env["ASAAS_CONNECTION_ENV"]="production";
    owner=false;
    await expect(existingDonationPix(db,"owner",donation.id,false)).rejects.toThrow();
    expect(paths).toHaveLength(0);
    owner=true;
    expect(await createDonationCharge(donation)).toBe(invoice.id);
    expect((await existingDonationPix(db,"owner",donation.id,false)).kind).toBe("ready");
    paid=true;
    expect(await confirmConnectionPayment(db,invoice.id,"evt_1")).toBe("confirmed");
    expect((await existingDonationPix(db,"owner",donation.id,true)).kind).toBe("empty");
    expect(paths.filter(p=>p.startsWith("POST"))).toEqual(["POST /asaas/payments"]);
    expect(paths.filter(p=>p.endsWith("/pixQrCode"))).toHaveLength(1);
    expect(events[1]).toMatchObject({p_event_id:"evt_1",p_payment:{status:"RECEIVED",id:invoice.id}});
  } finally {
    globalThis.fetch=oldFetch;
    for(const [key,val] of previous) if(val===undefined)delete process.env[key];else process.env[key]=val;
  }
});

test("unrelated payments, wrong prices, recurring charges and test links are rejected",()=>{
  for(const patch of [{value:24},{originalValue:35},{customer:"wrong"},{subscription:"sub_1"},
    {billingType:"BOLETO"},{externalReference:donation.id},{invoiceUrl:"https://sandbox.asaas.com/i/test"}]){
    expect(()=>verifiedDonation({...invoice,...patch},donation)).toThrow();
  }
  const live=readFileSync("drizzle/migrations/0064_pix_apoio.sql","utf8");
  expect(live).toContain("d.provider = 'asaas_live' AND d.status = 'confirmed'");
  expect(live).toContain("TO service_role");
  expect(live).toContain("FOR UPDATE");
  expect(live).toContain("ON CONFLICT (provider,event_id) DO NOTHING");
  expect(checkout).toContain('checkout: z.literal("live-pix")');
  expect(readFileSync("drizzle/manual/0064_pix_apoio_editor.sql","utf8")).toContain(live);
});

test("donation table is private with server-only writes and explicit public opt-in",()=>{
  expect(sql).toContain('show_on_hall boolean NOT NULL DEFAULT false');
  expect(sql).toContain('ALTER TABLE public.donations ENABLE ROW LEVEL SECURITY');
  expect(sql).toContain('GRANT SELECT ON public.donations TO authenticated');
  expect(sql).not.toMatch(/GRANT (ALL|INSERT|UPDATE|DELETE) ON public\.donations TO authenticated/);
  expect(sql).toContain('d.status = \'confirmed\'');
  expect(sql).toContain('pref.show_on_hall = true');
  expect(sql).toContain('REVOKE ALL ON FUNCTION public.hall_of_fame');
  expect(checkout).toContain('showOnHall: z.boolean()');
});
test("webhook checks identity, amount, sandbox and refund independently of subscriptions",()=>{
  expect(service).toContain('donation_external_id_mismatch');
  expect(service).toContain('donation_amount_mismatch');
  expect(service).toContain('donation_webhook_requires_sandbox');
  expect(service).toContain('ev.type === "payment_refunded"');
  expect(webhook).toContain('applyDonationEvent');
  expect(webhook).toContain('donorResult ?? await applyEvent');
  expect(service).not.toContain('sync_profile_plan');
});
