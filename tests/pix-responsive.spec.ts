import { test, expect } from "@playwright/test";

for (const width of [320, 390, 768, 1440]) {
  test("Pix interno mantém código, valor e controles em " + width + "px", async ({ page }) => {
    await page.setViewportSize({width,height:844});
    await page.addInitScript(() => {
      Object.defineProperty(navigator,"clipboard",{configurable:true,value:{writeText:async()=>{}}});
    });
    await page.goto("/tests/ui-harness.html?page=pix");
    await expect(page.getByRole("heading",{name:"Pagar com Pix"})).toBeVisible();
    await expect(page.getByRole("img",{name:"QR Code Pix da cobrança"})).toBeVisible();
    await expect(page.getByLabel("Pix Copia e Cola")).toHaveValue("000201TEST_ONLY_NOT_A_PAYABLE_PIX_CODE");
    await expect(page.getByText(/R\$\s*5,00/)).toBeVisible();
    await page.getByRole("button",{name:"Copiar código Pix"}).click();
    await expect(page.getByRole("button",{name:"Código copiado"})).toBeVisible();
    expect(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth+1)).toBe(true);
    await page.screenshot({path:"test-results/pix-"+width+".png",fullPage:true});
    await page.getByRole("button",{name:"Já paguei — verificar"}).click();
    await expect(page.getByRole("heading",{name:"Pagamento confirmado"})).toBeVisible();
    await expect(page.getByRole("img",{name:"QR Code Pix da cobrança"})).toHaveCount(0);
  });
}
test("Pix copia e cola tem fallback manual quando o navegador bloqueia clipboard",async({page})=>{
  await page.addInitScript(()=>Object.defineProperty(navigator,"clipboard",{configurable:true,value:{writeText:async()=>{throw new Error("denied");}}}));
  await page.goto("/tests/ui-harness.html?page=pix");
  await page.getByRole("button",{name:"Copiar código Pix"}).click();
  await expect(page.getByText("Código selecionado. Use a opção Copiar do dispositivo.")).toBeVisible();
  const field=page.getByLabel("Pix Copia e Cola");
  expect(await field.evaluate((el:HTMLTextAreaElement)=>el.selectionEnd-el.selectionStart)).toBe("000201TEST_ONLY_NOT_A_PAYABLE_PIX_CODE".length);
});
for (const state of ["expired","error"]) {
  test("Pix "+state+" não exibe código antigo e pode consultar novamente",async({page})=>{
    await page.goto("/tests/ui-harness.html?page=pix&pixState="+state);
    await expect(page.getByRole("img",{name:"QR Code Pix da cobrança"})).toHaveCount(0);
    await page.getByRole("button",{name:"Atualizar Pix"}).click();
    await expect(page.getByRole("img",{name:"QR Code Pix da cobrança"})).toBeVisible();
  });
}
