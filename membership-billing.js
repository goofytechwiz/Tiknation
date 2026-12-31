/* TikNation supporter billing — hidden until server-side Stripe readiness is confirmed. */
(function initTikNationMembershipBilling(){
  const checkoutButton=document.getElementById("supporter-checkout");
  const manageButton=document.getElementById("membership-manage");
  const statusLine=document.getElementById("membership-payment-status");
  if(!checkoutButton||!manageButton||!statusLine)return;
  let refreshInFlight=false;
  const show=(button,visible)=>{button.hidden=!visible;button.disabled=!visible;};
  async function refresh(){
    if(refreshInFlight)return;
    refreshInFlight=true;
    try{
      if(!window.__TIKNATION_SUPABASE_CLIENT){show(checkoutButton,false);show(manageButton,false);statusLine.textContent="Membership billing is not connected. No payments are active.";return;}
      const client=window.__TIKNATION_SUPABASE_CLIENT;
      const sessionResult=await client.auth.getSession();
      if(sessionResult.error||!sessionResult.data?.session?.user){
        show(checkoutButton,false);show(manageButton,false);
        statusLine.textContent="Sign in to check membership options. TikNation's community remains free.";
        return;
      }
      const result=await client.functions.invoke("tiknation-payments",{body:{action:"status"}});
      if(result.error||!result.data){
        show(checkoutButton,false);show(manageButton,false);
        statusLine.textContent="Payment setup is not complete yet. No charges can be made.";
        return;
      }
      const state=result.data,ready=state.configured===true;
      show(checkoutButton,ready&&!state.membership_active);
      show(manageButton,ready&&state.has_billing_profile===true);
      if(!ready)statusLine.textContent="Supporter checkout is being prepared. No prices are set and no payments are being collected.";
      else if(state.test_mode)statusLine.textContent="Payment testing is enabled. Test mode only — no real charges.";
      else statusLine.textContent="Supporter billing is available. Review the price carefully before confirming on Stripe.";
    }catch(error){
      show(checkoutButton,false);show(manageButton,false);
      statusLine.textContent="Membership billing is temporarily unavailable. No payment has been taken.";
    }finally{refreshInFlight=false;}
  }
  checkoutButton.addEventListener("click",async()=>{
    checkoutButton.disabled=true;
    try{
      const client=window.__TIKNATION_SUPABASE_CLIENT;
      const result=await client.functions.invoke("tiknation-payments",{body:{action:"checkout"}});
      const url=result.data?.url;
      if(result.error||typeof url!=="string"||!url.startsWith("https://checkout.stripe.com/"))throw new Error(result.data?.error||"Checkout is not ready yet.");
      window.location.assign(url);
    }catch(error){if(typeof toast==="function")toast(error.message||"Checkout could not start. No payment was taken.");checkoutButton.disabled=false;}
  });
  manageButton.addEventListener("click",async()=>{
    manageButton.disabled=true;
    try{
      const client=window.__TIKNATION_SUPABASE_CLIENT;
      const result=await client.functions.invoke("tiknation-payments",{body:{action:"portal"}});
      const url=result.data?.url;
      if(result.error||typeof url!=="string"||!url.startsWith("https://billing.stripe.com/"))throw new Error(result.data?.error||"Billing management is not ready yet.");
      window.location.assign(url);
    }catch(error){if(typeof toast==="function")toast(error.message||"Billing management is unavailable.");manageButton.disabled=false;}
  });
  const client=window.__TIKNATION_SUPABASE_CLIENT;
  if(client?.auth?.onAuthStateChange)client.auth.onAuthStateChange(()=>{void refresh();});
  window.addEventListener("load",()=>{void refresh();});
  window.refreshTikNationMembershipBilling=refresh;
  void refresh();
})();
