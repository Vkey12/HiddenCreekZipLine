const nameKey=(value:string)=>value.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{M}]/gu,'')
export function cleanPhone(value:string){return value.normalize('NFKC').replace(/[\s().-]/g,'')}
function phoneKey(value:string){
 const digits=cleanPhone(value).replace(/^(?:\+|00)/,'')
 const kenya=digits.match(/^(?:2540?|0)?([17]\d{8})$/)
 return kenya?'254'+kenya[1]:digits
}
export function contactErrors(data:Record<string,any>,sw:boolean,minor:boolean){
 const errors:Record<string,string>={}
 const name=nameKey(data.emergency||'')
 const t=(en:string,ki:string)=>sw?ki:en
 if(!name||name===nameKey(data.rider||'')||(minor&&name===nameKey(data.guardian||''))){
  errors.emergency=minor?t('Please give the full name of someone other than the child or their guardian.','Andika jina kamili la mtu mwingine tofauti na mtoto na mlezi wake.'):t('Please enter someone else’s full name. We need a person we can call for you.','Tafadhali andika jina kamili la mtu mwingine tunayoweza kumpigia simu kwa niaba yako.')
 }
 for(const k of ['phone','contact']){
  const v=cleanPhone(data[k]||'')
  if(!/^\+?[0-9]{8,15}$/.test(v)||/^(\d)\1+$/.test(v.replace(/^\+/,''))) errors[k]=t('Check this phone number. Include the country code for numbers outside Kenya.','Hakiki namba hii. Kwa namba za nje ya Kenya, weka msimbo wa nchi.')
 }
 if(!errors.phone&&!errors.contact&&phoneKey(data.phone)===phoneKey(data.contact))
  errors.contact=t('Please use a different phone number for your emergency contact.','Tafadhali tumia namba tofauti ya simu ya mtu wa kupigiwa wakati wa dharura.')
 return errors
}
