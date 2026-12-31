// Ready-to-use communication drafts, not clinical protocols or automatic medical advice.
// A verified clinician chooses whether the wording applies, reviews the individual
// case and final plan, and explicitly sends it. Clinical governance must approve
// the library before production use. No patient identifiers or medical data.
const review=(title,subject,extra='')=>({
 id:'starter-'+title,title,kind:'approve',subject,extra,
 body:`Thank you for sharing ${subject}. I’ve reviewed your answers and the routine available in your SKN ID. Your reviewed routine contains the products and directions I have selected for you, based on the information available.${extra?' '+extra:''} Please follow the directions in your reviewed plan and seek further advice if your symptoms change or you have concerns.`
})
const message=(title,kind,body)=>({id:'starter-'+title,title,kind,body})
export const starters=[
 review('Acne','your concerns about acne and breakouts'),
 review('Pigmentation','your concerns about pigmentation and uneven skin tone'),
 review('Dark circles','your concerns about the skin around your eyes','Only use products in areas specified in your reviewed plan.'),
 review('Dryness','your concerns about dryness or tightness'),
 review('Excess oil','your concerns about oiliness'),
 review('Visible pores','your concerns about visible pores'),
 review('Ageing','your concerns about changes in the appearance of your skin'),
 review('Uneven texture','your concerns about uneven skin texture'),
 review('Redness','your concerns about redness or irritation'),
 review('Shaving or hair removal irritation','the irritation you experience around shaving or hair removal'),
 review('General review','your skin history, goals and current routine'),
 review('Balanced skin','your current routine and skincare goals'),
 review('Combination skin','the different skin concerns you experience across your face'),
 review('No active concern','your current routine and skincare preferences'),
 review('Multiple concerns','the different skin concerns you would like to address'),
 review('Sensitive or reactive skin','your experiences with sensitive skin and product reactions','The selected products are listed in the reviewed plan; avoid adding unreviewed products without checking suitability.'),
 review('Allergy or ingredient concern','your ingredient concerns and reported allergies','The review reflects the information you provided. If you discover a new allergy or reaction, seek individual advice before continuing.'),
 review('Routine or product adjustment','your existing skincare routine','Please refer to the current reviewed plan for any changes to products, timings and instructions.'),
 review('Budget or preference adjustment','your budget and product preferences','The reviewed routine identifies the products I have selected; check the current price and pack when purchasing.'),
 message('Uncertain skin type','question','Thanks for completing your questionnaire. Could you describe how your skin usually feels after washing, and whether it feels different in different areas of your face? This will help me understand the information needed to review your routine.'),
 message('Current treatments or health context','question','Thank you for the information you shared. Before completing your review, I need to understand your current treatments. Please tell me the names of the products or medications you are using, how often you use them, and any relevant advice you have already received from a healthcare professional.'),
 message('More information needed','question','Thank you for completing your questionnaire. I need a little more context before making a decision. Please describe your main concern, when you first noticed it, any recent changes, and the products you currently use. Once you reply, I can review the additional information.'),
 message('Clarify reactions or allergies','question','Before I can complete your review, please tell me which product or ingredient caused the reaction, what you noticed, and when it happened. If you have been advised to avoid any ingredients, please include those as well.'),
 message('Clarify current routine','question','Thank you for sharing your details. Could you list the products you currently use in the morning and evening, including their names and how often you use them? This will help me review the proposed routine.'),
 message('In-person assessment','refer','Thank you for sharing your questionnaire. A remote skincare routine review is not sufficient for me to complete an assessment in this case. I recommend arranging an in-person consultation with a qualified dermatologist, who can examine your skin and review your history before deciding on the next steps.'),
 message('Further clinical assessment','refer','I have reviewed the information you provided. Further clinical assessment is needed before I can recommend changes to your routine. Please arrange an in-person consultation with a qualified healthcare professional. If you have urgent symptoms or are experiencing a medical emergency, seek urgent medical care.')
]
export const templateGroups={approve:'Routine reviews',question:'Information requests',refer:'In-person assessment'}

const skinContext={
 'Balanced':'your skin usually feels balanced after washing',
 'Dry or tight':'you notice dryness or tightness after washing',
 'Oily':'your skin often feels oily',
 'Oily in some areas and dry in others':'some areas feel oily while others feel dry',
 'Irritated':'your skin feels irritated after washing',
 'Unsure':'you are unsure how to describe your skin type'
}
function humanList(values){
 if(values.length<2)return values[0]||''
 return values.slice(0,-1).join(', ')+' and '+values.at(-1)
}
// Generate a complete response from known questionnaire options. Do not insert
// unstructured medical history or infer a diagnosis, condition or new treatment.
export function personalizeTemplate(template,patientName='',questionnaire={}){
 if(!String(template.id).startsWith('starter-'))return template.body
 const name=String(patientName).trim().split(/\s+/)[0]
 const greeting=name&&!name.includes('@')?'Hi '+name+', ':''
 const a=questionnaire.answers||{}
 const validConcerns=Array.isArray(a.concerns)?a.concerns.filter(c=>starters.some(t=>t.title===c)&&!['Other','None'].includes(c)).map(c=>c.toLowerCase()):[]
 const concern=humanList(validConcerns)
 const skin=skinContext[a.skin]
 if(template.kind==='approve'){
   const subject=['General review','Multiple concerns','No active concern'].includes(template.title)&&concern?'your concerns about '+concern:template.subject
   const context=skin?' I’ve taken into account that '+skin+'.':''
   const budget=template.title==='Budget or preference adjustment'&&a.budget&&a.budget!=='Flexible'?' I’ve also considered your reported budget of '+a.budget.toLowerCase()+' per product.':''
   const extra=template.extra&&template.title!=='Budget or preference adjustment'?' '+template.extra:''
   return (greeting?greeting+'thank you':'Thank you')+' for sharing '+subject+'.'+context+budget+' I’ve selected the products and directions in your reviewed SKN ID based on the information you provided.'+extra+' Please seek further advice if your skin changes or you have new concerns.'
 }
 if(template.title==='More information needed'&&concern)return (greeting?greeting+'thank you':'Thank you')+' for telling me about '+concern+'. Before I complete your review, could you describe when you first noticed these concerns, any recent changes, and the products you currently use? I can review the additional information once you reply.'
 if(template.kind==='refer'&&concern)return (greeting?greeting+'thank you':'Thank you')+' for sharing your concerns about '+concern+'. I’ve reviewed the information you provided, and an in-person assessment is more appropriate before deciding on changes to your routine. Please arrange a consultation with a qualified dermatologist.'+(template.title==='Further clinical assessment'?' If you have urgent symptoms or are experiencing a medical emergency, seek urgent medical care.':'')
 return greeting?greeting+template.body.charAt(0).toLowerCase()+template.body.slice(1):template.body
}
