/* "Explain this dish": a menu guide that describes any dish and answers follow-up questions.
   Answers come only from the menu data (description, spice, portion, allergens, pairings),
   so the guide never invents facts; anything else is passed to the server. */
(function(){
const {esc,byId,catOf,inr,ALLERGENS,alNames}=window.T;

const HOT=/(chilli|chili|sichuan|kung pao|chettinad|peshwari|tom yum|malabari|hot garlic|black bean|jalape|xo|kashmiri|kadhai|kolhapuri)/i;
function spice(d){if(d.cat==='dessert')return 0;if(!d.spicy)return 1;const t=(d.name+' '+d.desc).toLowerCase();
 if(d.spicy&&HOT.test(t))return 4;if(d.spicy)return 3;if(/(tikka|tandoor|masala|biryani|curry|kebab)/.test(t))return 2;return 1}
const SPICE_WORDS=['Not spicy at all.','Very mild. Barely any heat.','Gently spiced. Flavourful, not hot.','Medium heat. Warm, with a noticeable kick.','Properly spicy. The chef can tone it down if you ask.'];

const KIND={app:'small plate',soup:'soup',pasta:'pasta or risotto',pizza:'Roman-style pizza',burger:'sandwich or burger',main:'large plate',asian:'Asian dish',indian:'regional Indian speciality',dessert:'dessert'};
/* pairings point at real dishes on this menu, so the guest can add them in one tap */
function pairing(d){const n=d.name.toLowerCase();
 if(d.cat==='indian'){
  if(/biryani|rice/.test(n))return{ids:['indian4'],why:'A bowl of Dal Makhani sits beautifully alongside.'};
  if(/bread|kulcha/.test(n))return{ids:['indian0','indian4'],why:'Made for scooping up Kushrang Royal Paneer or Dal Makhani.'};
  if(/dal/.test(n))return{ids:['indian12','indian13'],why:'Best with Steamed Basmati Rice or Indian Breads.'};
  return{ids:['indian13','indian12'],why:'Pairs well with Indian Breads or Steamed Basmati Rice to soak up the gravy.'}}
 if(d.cat==='app')return d.veg?{ids:['indian4','indian13'],why:'A lovely start before Dal Makhani and Indian Breads.'}:{ids:['indian8','indian13'],why:'A great start before Murgh-e-Ambari with Indian Breads.'};
 if(d.cat==='soup')return{ids:['app0'],why:'Light enough to follow with an Iceberg Salad.'};
 if(d.cat==='pasta'||d.cat==='pizza')return{ids:['app3','app0'],why:'Goes nicely with a Quinoa Salad or an Iceberg Salad.'};
 if(d.cat==='burger')return{ids:['soup0','app3'],why:'Start with a Broccoli & Kale Soup or a Quinoa Salad.'};
 if(d.cat==='main')return{ids:['soup0','app4'],why:'Start with a Broccoli & Kale Soup or a Roasted Beetroot Salad.'};
 if(d.cat==='asian')return/(rice|noodle)/.test(n)?{ids:['asian0','asian4'],why:'Lovely with a Thai curry or the Mapo Tofu.'}:{ids:['asian7'],why:'Add Wok Fried Rice or Noodles on the side.'};
 if(d.cat==='dessert')return{ids:['dessert4','dessert7'],why:'Or share a second sweet: Gulab Jamun or a scoop of ice cream.'};
 return{ids:[],why:''}}
function portion(d){const g=+d.g,k=+d.kcal;if(!g)return'Served as a sharing platter for the table.';
 const size=g>=550?'A generous portion, easy to share between two.':g<=200?'A light portion, good alongside other dishes.':'A full portion for one.';
 return `About ${g} g${k?` and ${k} kcal`:''}. ${size}`}
function allergenText(d,mine){if(!d.al.length)return'None of the major allergens are listed for this dish. Please still tell your server about any severe allergy.';
 const c=d.al.filter(x=>mine.includes(x));
 return `It contains ${alNames(d.al).join(', ').toLowerCase()}.${c.length?` That includes ${alNames(c).join(' and ').toLowerCase()}, which you asked us to avoid.`:''} The kitchen can advise on changes.`}
function describe(d){const k=KIND[d.cat]||'dish',lvl=spice(d);
 const first=`${d.name} is ${d.veg?'a vegetarian':(/^[aeiou]/i.test(k)?'an':'a')} ${k} from our ${catOf(d.cat).name} section.`;
 const body=d.desc.replace(/\.$/,'')+'.';
 const heat=d.cat==='dessert'?'':` ${SPICE_WORDS[lvl]}`;
 return `${first} ${body}${heat}`}
function tags(d){const t=[];if(d.cat!=='dessert')t.push(`Spice ${spice(d)}/5`);t.push(d.vegan?'Vegan':d.veg?'Vegetarian':'Non-vegetarian');
 if(d.g)t.push(`${d.g} g`);d.al.slice(0,3).forEach(a=>t.push(`Contains ${ALLERGENS[a].toLowerCase()}`));return t}
function answer(d,q,mine){const s=q.toLowerCase();
 if(/spic|hot|chil|heat|mild/.test(s))return SPICE_WORDS[spice(d)]+(spice(d)>=3?' You can ask for it milder in the note for the chef.':'');
 if(/vegan/.test(s))return d.vegan?'Yes, it is marked vegan on our menu.':d.veg?'It is vegetarian but not marked vegan. Your server can check with the chef.':'No, it is non-vegetarian.';
 if(/veg|meat|chicken|non/.test(s))return d.veg?'Yes, it is vegetarian.':'No, it is non-vegetarian.';
 if(/allerg|nut|gluten|dairy|milk|egg|shell|fish|soy|sulph|sulf|pork|alcohol|peanut/.test(s))return allergenText(d,mine);
 if(/size|portion|share|big|small|much|gram|kcal|calor/.test(s))return portion(d);
 if(/with|pair|side|drink|go|accompan/.test(s)){const p=pairing(d);return p.why||'It works well on its own.'}
 if(/price|cost|how much|₹|rupee/.test(s))return `${inr(d.price)}, plus GST.`;
 if(/long|time|wait|quick/.test(s))return'Most dishes reach your table in 15 to 20 minutes. You can follow it live after ordering.';
 return'I can tell you about the spice, portion, allergens and what goes with it. For anything else, your server will be happy to help.'}

window.Explain=Object.freeze({describe,tags,answer,pairing,portion,allergenText,spice});
})();
