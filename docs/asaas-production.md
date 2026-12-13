# Asaas production: Eternal subscriptions

The existing Lovable Asaas app + chat connection is the chosen production path. Keep Sandbox credentials and donations separate. Do not enable real subscriptions or publish until the checks below pass.

## Configure without making a charge

1. Create a separate Asaas connection in Lovable, with Environment = Production and the matching production API key entered in the secure connection form. Do not paste credentials into chats, source files or client-side settings.
2. Unlink the project from the old Sandbox **connector** and link the new production connection. Preserve the separate Sandbox credentials and records. Verify the connection using a read-only request.
3. In server secrets, set `ASAAS_CONNECTION_ENV=production` only after the linked connection has been verified; `ASAAS_CONNECTION_KEY` and `LOVABLE_API_KEY` are provided through the Lovable integration. Keep `ASAAS_LIVE_BILLING_ENABLED=false` while preparing. The existing `ASAAS_ENV=sandbox` and its separate API key/token may remain for Sandbox donations.
4. Register the production webhook at the **published** Eternal HTTPS origin + `/api/public/asaas-webhook`. Generate a separate random token (32–255 characters, no spaces, not an API key), and save it as the server secret `ASAAS_CONNECTION_WEBHOOK_TOKEN`. Choose API v3 and relevant payment/recurrence events: PAYMENT_CREATED, PAYMENT_UPDATED, PAYMENT_CONFIRMED, PAYMENT_RECEIVED, PAYMENT_OVERDUE, PAYMENT_REFUNDED, PAYMENT_CHARGEBACK_REQUESTED, PAYMENT_CHARGEBACK_DISPUTE, SUBSCRIPTION_DELETED, SUBSCRIPTION_INACTIVATED. Check the actual production event list and delivery logs. Never reuse the Sandbox webhook token.
5. Before opening checkout, verify that the current code is deployed with the endpoint reachable, the production connection and webhook credentials match, the webhook queue is active and checks pass. Only with the owner's approval set `ASAAS_LIVE_BILLING_ENABLED=true`.
6. A first end-to-end real purchase requires an explicitly consenting payer. Confirm the invoice is at the production Asaas host, verify the paid amount and plan in the provider, check the webhook and benefits, verify subsequent delivery and cancellation. Do not simulate success or create a charge for someone else.

Current catalog: Eternal R$5/month, Eternal Sunshine R$10/month. Standard Pix generates a monthly invoice that the payer must pay; card recurrence depends on the first successful card payment and Asaas settings. Real fees and settlement depend on the account. Disabling the live checkout flag stops new checkouts, not existing recurring charges. Keep webhooks active to reconcile already-paid subscriptions and use the provider to cancel real renewals where authorized.

Official documentation: https://docs.lovable.dev/integrations/asaas and https://docs.asaas.com/docs/receba-eventos-do-asaas-no-seu-endpoint-de-webhook

## Conventional Pix subscription compatibility

The Asaas subscription API accepts PIX. Asaas can also represent a recurring Pix-payable invoice as BOLETO (see https://docs.asaas.com/docs/formas-de-cobran%C3%A7a). Eternal keeps the requested PIX method locally, accepts only PIX/BOLETO for this conventional manual-payment flow, and records the actual provider billing type in payment history. CREDIT_CARD remains strictly CREDIT_CARD. UNDEFINED, missing or unrelated methods are rejected. All customer, reference, price, interval, invoice-domain and payment-status verification remains in force. When a pending subscription already exists, reconcile by its exact externalReference rather than creating another one; do not pay if the hosted invoice does not offer the agreed method or value.

## Cancel a previously unlinked subscription

The owner selects a specific subscription from Minha assinatura. For production, the server looks up exactly one Asaas record using its original local reference and verified customer, including deleted records. It checks the remote identity before deletion and links the record before requesting cancellation. A successful provider deletion or a verified already-deleted record is required before the local renewal is disabled. A missing or ambiguous remote record remains reserved for manual reconciliation; no replacement charge is created. The amount/method checks for payment activation are unchanged; an incorrect provider price or method must not stop its rightful owner from canceling. Asaas removal also removes linked unpaid charges; it does not refund paid ones. See https://docs.asaas.com/reference/remover-assinatura and https://docs.asaas.com/reference/listar-assinaturas.
