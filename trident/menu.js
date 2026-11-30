// Menu from The Restaurant, Trident Agra (Nov '26 menu). Names, prices, calories, weights, veg/vegan marks and
// allergen codes are as printed. Format: name|veg(1/0)|kcal|grams|description|photo|spicy(1)|price in rupees|allergens|vegan(1)
// Allergen codes as on the menu: D dairy, G gluten, N nuts, E egg, SF shellfish, F fish, P pork, A alcohol, SU sulphites, SY soy.
// The menu's S (spicy) is kept as the spicy flag. Buffets (breakfast 1450, lunch 1850, dinner 2150) are not ordered at the table.
window.MENU = [
 {id:'soup', name:'Soups', icon:'bowl', items:`
Broccoli & Kale Soup|1|180|231|A creamy blend of broccoli and kale, delicately seasoned with herbs|broccoli-kale-soup||550|D|
Hathras Amber Shorba|1|190|229|Cumin tempered, fiery roasted tomato soup infused with the sharp aroma of asafoetida|tomato-soup||550|G|1
Moringa Soup · Vegetable|1|210|239|Wholesome blend of superfood moringa with curry leaves oil|moringa-soup||550||1
Moringa Soup · Chicken|0|145|260|Wholesome blend of superfood moringa with curry leaves oil|chicken-soup||599||
Umami Soy Garlic Soup · Vegetable|1|175|251|Crispy noodles|veg-noodle-soup||550|G,SY|1
Umami Soy Garlic Soup · Chicken|0|210|271|Crispy noodles|chicken-noodle-soup||599|SY,G,E|
Umami Soy Garlic Soup · Prawn|0|290|242|Crispy noodles|prawn-soup||699|G,SF,SY|`},
 {id:'app', name:'Small Plates', icon:'leaf', items:`
Iceberg Salad · Grilled Garden Vegetables|1|190|285|Iceberg lettuce, bread croutons, parmesan shavings|caesar-salad||650|G,D|
Iceberg Salad · Grilled Chicken|0|350|412|Iceberg lettuce, bread croutons, parmesan shavings|grilled-chicken-salad||745|G,D|
Iceberg Salad · Grilled Prawn|0|320|412|Iceberg lettuce, bread croutons, parmesan shavings|prawn-salad||1200|G,D,SF|
Quinoa Salad|1|260|218|Cranberry, pinenuts, rocket leaves|quinoa-salad||650|N|1
Roasted Beetroot Salad|1|245|258|Orange segment, candied walnut, lettuce|beetroot-salad||650|N|
Avocado Cream Cheese Arancini|1|610|300|Arrabbiata sauce|arancini|1|899|G,D|
Thai Corn Cake|1|550|310|Guacamole, jalapeño and cucumber salsa|corn-cake||899|G|
Charred Prawn|0|610|450|Roasted pepper muhammara|charred-prawn||1200|D,N,SF|
Quesadillas · Vegetable|1|660|350|Folded tortilla, melted cheese|quesadilla-veg|1|950|D,G|
Quesadillas · Prawn|0|750|370|Folded tortilla, melted cheese, prawn|quesadilla-prawn|1|1250|D,G,SF|
Quesadillas · Chicken|0|800|355|Folded tortilla, melted cheese, chicken|quesadilla-chicken|1|1050|D,G|
Mughlai Pesto Paneer Tikka|1|1250|300|Stuffed cottage cheese cubes marinated with kewra, saffron, green chilli and cooked in clay oven|paneer-tikka|1|850|D,N|
Bharwan Mushroom|1|421|250|Indian spiced stuffed mushroom cooked in clay oven|bharwan-mushroom|1|899|D|
Zaveri Macchi Tikka|0|285|197|Peanut infused marinated sole cooked in clay oven|fish-tikka|1|1100|D,N,F|
Lamb Seekh Kebab|0|1010|280|Spiced lamb mince cooked in clay oven|seekh-kebab|1|1100|D|
Murgh Ke Sooley|0|893|300|Marinated morsels of chicken cooked in clay oven|chicken-tikka|1|899|D|`},
 {id:'pizza', name:'Roman-style Pizza', icon:'pizza', items:`
Primavera|1|920|469|Asparagus, baby corn, bell pepper, jalapeño, olives, sun dried tomatoes|primavera-pizza||1199|D,G|
Mushroom and Burrata|1|1280|640|Forest mushroom|burrata-pizza||1199|D,G|
Chlorophyll|1|940|486|Sauce verde, asparagus, broccoli, zucchini, edamame|green-pizza||1199|D,G|
Chicken Tikka Pizza|0|365|242|Onion, bell pepper, chicken tikka|chicken-tikka-pizza|1|1299|D,G|
Pizza Carne|0|1250|575|Chicken sausages, minced lamb|meat-pizza||1399|G,D|
Pepperoni|0|1120|516|Pilati, mozzarella, pepperoni (contains pork)|pepperoni-pizza||1399|G,P,SU|`},
 {id:'burger', name:'Gourmet Sandwiches and Burgers', icon:'stack', items:`
Paneer Khurchan Panini|1|540|316|Spiced cottage cheese with bell pepper, nimona pesto, green peas, walnut, basil, olive oil|panini|1|899|D,G,N|
Agra's Aloo Tikki Burger|1|720|441|Crisp potato patty, vegetables, lettuce, tomato|aloo-tikki-burger||899|D,G|
Classic Club Sandwich|0|780|455|Chicken, bacon, fried egg, cheddar, tomatoes (contains pork)|club-sandwich||999|D,G,P,E,SU|
Pulled Lamb Sandwich|0|1850|580|Confit lamb, fried egg, cheddar, mustard mayonnaise, pickled vegetables|pulled-lamb-sandwich||1150|D,G,E|
Rampuri Lamb Burger|0|1960|550|Chapli kebab patty, fried egg, cheddar, thecha mayonnaise, pickled onion|gourmet-burger|1|1199|D,G,E|
Curried Chicken Burger|0|1500|498|Chicken patty, lettuce, tomato and jalapeño|chicken-burger|1|1050|D,G|`},
 {id:'pasta', name:'Pasta and Risotto', icon:'swirl', items:`
Spinach Cavatelli|1|1050|280|Asparagus, parmesan, cream|spinach-pasta||1050|D,G|
Rigatoni Mama Rossa|1|1050|280|Rigatoni, aubergine, tomato sauce|rigatoni||1050|D,G|
Fettuccini Lamb Ragout|0|1280|300|Braised pulled lamb, pickled shallot, garlic chips|lamb-ragout|1|1150|D,G|
Mushroom Risotto|1|983|300|Creamy arborio rice with mushroom|mushroom-risotto||1200|D|
Shrimp and Saffron Risotto|0|904|300|Creamy arborio rice with shrimp and saffron|shrimp-risotto||1500|D,SF|
Chicken Risotto|0|985|300|Creamy arborio rice with chicken|chicken-risotto||1350|D|`},
 {id:'main', name:'International Large Plates', icon:'cloche', items:`
Roast Chicken|0|886|686|Mashed potato, sautéed vegetables, jus|roast-chicken||1050|D|
Grilled Chicken|0|1050|602|Polenta, green pepper and curry leaf jus|grilled-chicken||1200|D|
Seared Sole|0|470|407|Braised leek and green pea mash|seared-sole||1199|D,F|`},
 {id:'asian', name:'Asian Selection', icon:'grain', items:`
Thai Red or Green Curry · Asian Vegetables|1|617|570|Thai red or green curry, your choice|red-curry-veg|1|899|G,SY|1
Thai Red or Green Curry · Prawn|0|719|570|Thai red or green curry, your choice|prawn-curry|1|1199|G,SY,SF|
Thai Red or Green Curry · Fish|0|710|570|Thai red or green curry, your choice|fish-curry-thai|1|1099|G,SY,F|
Thai Red or Green Curry · Chicken|0|830|570|Thai red or green curry, your choice|thai-green-curry|1|999|G,SY|
Mapo Tofu|1|650|480|Celery, black bean, soy, peanut|mapo-tofu|1|899|G,SY,N|1
Thai Steamed Fish|0|520|300|Bok choy, chilli lime broth|steamed-fish|1|1099|G,SU,SY,F|
Angkor Wat Chicken|0|893|320|Bullet chilli, peanuts, spring onion|angkor-chicken|1|899|E,N,SY,G|
Wok Fried Rice or Noodles · Vegetable|1|520|380|Wok tossed, rice or noodles, your choice|veg-fried-rice|1|750|G,SY|1
Wok Fried Rice or Noodles · Prawn|0|430|395|Wok tossed, rice or noodles, your choice|prawn-fried-rice|1|1099|G,E,SY,SF|
Wok Fried Rice or Noodles · Chicken|0|440|420|Wok tossed, rice or noodles, your choice|nasi-goreng|1|899|G,E,SY|`},
 {id:'indian', name:'Regional Indian Specialities', icon:'lotus', items:`
Kushrang Royal Paneer|1|712|350|Cottage cheese cubes cooked in tomato gravy, bell pepper|paneer-butter-masala||899|D,N|
Mateera Hara Pyaaz|1|424|320|Watermelon cubes tossed in cashew rich spring onion gravy|kadai-curry||850|D,N|
Tawa Khumb Khazana|1|340|255|Button mushroom tossed with onion, tomato and powdered spices|mushroom-curry|1|850|D,N|
Peanut Spiced Bhindi|1|413|300|Okra tossed with peanut, powder spices|bhindi|1|850|D,N|1
Dal Makhani|1|750|320|Overnight cooked whole black lentil, finished with butter, fresh fenugreek leaves|dal-makhani|1|799|D|
Jeera Moong Dal|1|445|350|Garlic and cumin tempered yellow moong dal|moong-dal|1|699||1
Fish Mappas|0|890|300|Fish poached in curry leaves tempered spiced coconut sauce|fish-mappas||1199|F|
Champaran Meat|0|1100|350|Rustic flavourful lamb curry from Champaran district of Bihar|rogan-josh|1|1250|D|
Murgh-e-Ambari|0|890|350|Morsels of chicken simmered in almond, tomato gravy|butter-chicken||1099|D,N|
Nizam's Dum Biryani · Vegetable|1|688|560|Slow cooked dum biryani|veg-biryani|1|850|D|
Nizam's Dum Biryani · Chicken|0|1012|571|Slow cooked dum biryani|biryani|1|999|D|
Nizam's Dum Biryani · Lamb|0|1217|591|Slow cooked dum biryani|lamb-biryani|1|1199|D|
Steamed Basmati Rice|1|309|300|Fluffy long grain basmati|basmati-rice||399||1
Indian Breads|1|300|207|Plain naan, butter naan, garlic naan, tandoori roti, butter roti, missi roti, lachha paratha, mint paratha, mirchi paratha. Tandoor 12 to 3:30 pm and 7 to 11 pm|indian-breads||299|D,G|
Kulcha|1|500|250|Paneer kulcha, potato kulcha, onion kulcha, cheese kulcha. Tandoor 12 to 3:30 pm and 7 to 11 pm|kulcha||399|D,G|`},
 {id:'dessert', name:'Retreat', icon:'drop', items:`
Petha Royale Cheesecake|0|1350|250|Local delicacy|cheesecake||699|D,E|
Molten Chocolate Cake|0|560|250|Vanilla ice cream, chocolate chips|chocolate-lava-cake||599|D,G,E|
Apple and Cinnamon Tart|1|1225|280|Vanilla ice cream|apple-tart||599|D,G|
Coconut Chia Pudding|1|300|280|Sugar free|chia-pudding||499||1
Gulab Jamun|1|450|250|Deep-fried cottage cheese stuffed dumplings in sugar syrup|gulab-jamun||399|D,G,N|
Sugar Free Rasmalai|1|300|230|Sugar free poached cow milk dumpling, saffron milk, pistachio|rasmalai||499|D,G,N|
Seasonal Halwa|1|400|250|Please ask your server for seasonal availability and vegan option|halwa||399|D,N|1
Choice of Ice Cream|1|585|200|Chocolate, vanilla, butterscotch, mango, rajbhog|ice-cream||499|D|`}
].map(c=>({...c, items:c.items.trim().split('\n').map((l,i)=>{const[n,v,k,g,d,img,s,p,al,vg]=l.split('|');return{id:c.id+i,cat:c.id,name:n,veg:v==='1',vegan:vg==='1',kcal:k,g,desc:d,img,spicy:s==='1',price:+p||0,al:al?al.split(','):[]}})}));
