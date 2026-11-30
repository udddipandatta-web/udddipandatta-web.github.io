// Menu transcribed from The Restaurant, Trident Agra menu (4 pages). Format: name|veg(1/0)|kcal|grams|description|photo|spicy(1)|price in rupees|allergens
// PRICES ARE SAMPLE FIGURES FOR THE DEMO (the source menu had none). Allergens are a best guess from the dish description and must be confirmed by the chef.
// Allergen codes: G gluten, D dairy, E egg, P peanut, N tree nuts, F fish, S shellfish, Y soy, Se sesame, M mustard
window.MENU = [
 {id:'app', name:'Appetisers and Salad', icon:'leaf', items:`
Iceberg Caesar Salad|1|283|250|Parmesan and olives. Also with prawn or chicken tikka|caesar-salad||950|G,D,E
Quinoa Salad|1|416|250|Olives, bell peppers and pomegranate|||950|
Greek Salad|1|524|300|Feta and lemon dressing|||950|D
Caprese|1|550|300|Ripened tomato, bocconcini, pesto|caprese-salad||950|D,N
Poh-Pia-Tod|1|610|300|Vegetable spring roll. Also with chicken|spring-rolls|1|950|G,Y
Vegetable Tempura|1|1384|350|Crisp fried vegetables, sweet chilli dip|||950|G,E
Shrimp Tempura|0|1215|280|Crisp fried shrimp, sweet chilli dip|tempura||1350|G,E,S
Peshwari Paneer Tikka|1|1274|300|Cottage cheese layered with mint chutney, peshwari spices|paneer-tikka|1|950|D
Tandoori Aloo|1|610|350|Barrel stuffed potatoes with cottage cheese and nuts||1|950|D,N
Rajma Galouti|1|1104|300|Smoked red kidney bean galette flavoured with clove|||950|G,D
Tandoori Malai Broccoli|1|350|280|Broccoli florets marinated with yoghurt, cream cheese and cardamom, flamed in tandoor|||950|D
Kumb Ke Tinke|1|319|250|Stuffed mushroom galettes, marinated with yoghurt and tandoori spices||1|950|D
Stir Fried Shrimps|0|756|300|Garlic, soy and chilli||1|1350|S,Y
Malabari Tawa Fish|0|812|280|Chilli paste, coriander powder, lime, curry leaves||1|1150|F
Gondhraj Fish Tikka|0|825|300|Kaffir lime and kasoondi mustard marinated fish with nuts and chilli, cooked in clay oven||1|1150|G,D,N,F,M
Satay Gai|0|256|250|Grilled chicken satay, peanut sauce|chicken-satay||1150|G,P
Sichuan Chilli Chicken|0|810|300|Crispy fried chicken with sichuan chilli, peppercorn and green onions||1|1150|G,Y,Se
Kung Pao Chicken|0|790|300|Stir fried chicken, peanuts, vegetables||1|1150|G,P,N,Y
Tandoori Chicken|0|900|400|Half roast chicken, mustard oil, yoghurt, sundried spices|tandoori-chicken|1|1295|D,M
Murg Tikka Chandi|0|800|300|Chicken morsels cooked with cheese, yoghurt, cardamom, silver leaves||1|1150|D
Peshwari Chicken Tikka|0|893|300|Chicken thigh marinated with kashmiri chilli, tandoori spices||1|1150|D
Lamb Seekh Kebab|0|1010|280|Skewered minced lamb, cooked in tandoor|seekh-kebab|1|1250|G
Vegetarian Kebab Platter|1|1213|650|Tandoori paneer tikka, rajma galouti and tandoori aloo||1|1850|G,D,N
Non-Vegetarian Kebab Platter|0|1250|650|Lamb seekh kebab, fish tikka and chicken tikka||1|2150|G,D,F`},
 {id:'soup', name:'Soup', icon:'bowl', items:`
Cream of Asparagus and Leek|1|390|200|Velvety, finished with cream|||550|D
Thyme Infused Wild Mushroom|1|353|200|Woodland mushrooms, fresh thyme|||550|D
Roasted Tomato and Basil|1|346|200|Slow roasted tomatoes, basil|tomato-soup||550|
Minestrone|1|220|240|White beans, basil, seasonal vegetables, parmesan|||550|G,D
Vegetable Sweet Corn|1|83|180|Can be vegan|||550|Y
Vegetable Lemon Coriander|1|57|180|Bright, light and fragrant|||550|
Vegetable Hot and Sour|1|200|200|Peppery, tangy broth||1|550|Y
Chicken Sweet Corn|0|161|190|A comforting classic|||650|Y
Chicken Lemon Coriander|0|100|180|Clear broth, lemon, coriander|||650|
Chicken Mulligatawny|0|403|170|Spiced lentil and chicken soup|||650|
Tom Yum|0|345|200|Lemon grass, kaffir lime, chilli, lime. With prawn or chicken|tom-yum|1|650|S`},
 {id:'risotto', name:'Risotto', icon:'grain', items:`
Asparagus, Broccoli, Pea|1|1200|300|Spring greens, parmesan|||1150|D
Beetroot with Feta|1|1450|300|Earthy beetroot, crumbled feta|||1150|D
Wild Mushroom and Mascarpone|1|983|300|Creamy arborio, wild mushrooms, mascarpone|mushroom-risotto||1150|D
Melange of Vegetable|1|1388|300|Sundried tomato pesto|||1150|D,N
Shrimp and Saffron|0|904|300|Saffron arborio, sautéed shrimp|||1495|S`},
 {id:'pasta', name:'Pasta', icon:'swirl', items:`
Penne Pomodoro|1|555|280|Basil and buffalo mozzarella|penne-pasta||1050|G,D
Wild Mushroom Fusilli|1|555|280|Asparagus and parmesan|||1050|G,D
Spinach & Ricotta Fagottini|0|985|300|Tomato cream sauce|||1250|G,D
Roasted Pumpkin Ravioli|0|1800|280|Brown butter sauce|||1250|G,D
Fusilli Carbonara|0|859|300|Cream, bacon, parmesan, egg|||1250|G,D,E
Spaghetti Shrimp|0|1236|300|Aglio olio peperoncini|shrimp-pasta|1|1395|G,S
Trident Signature Penne|0|548|300|Chicken, parmesan and tomato cream|||1250|G,D`},
 {id:'pizza', name:'Signature Thin Crust Pizza', icon:'pizza', items:`
Margherita|1|1703|520|Tomato, mozzarella, basil|margherita-pizza||1095|G,D
Primavera|1|692|690|Asparagus, olive, mushroom, corn, tomato, jalapeño and bell pepper|||1095|G,D
Paneer Tikka with Bellpepper|1|1553|550|Tandoori paneer, bell peppers|||1095|G,D
Shrimp Marinara|0|590|580|Shrimp, tomato, garlic|||1395|G,S
Chicken Tikka|0|2053|790|Charred onion|||1295|G,D
Pepperoni|0|1042|560|Classic pepperoni, mozzarella|pepperoni-pizza||1295|G,D
Ham and Bacon|0|2040|560|Smoky ham, crisp bacon|||1295|G
Lamb Kebab|0|1529|560|Spiced lamb kebab||1|1350|G`},
 {id:'burger', name:'Gourmet Sandwich and Burger', icon:'stack', items:`
Choice of Sandwich|1|511|510|Plain, toasted or grilled; white or multigrain; chicken, cheese, tomato, cucumber|||750|G,D
Vegetarian Club|1|979|400|Triple decker, garden vegetables|||850|G,E
Traditional Club|0|1544|410|Chicken, bacon and fried egg|club-sandwich||1050|G,E
Vegetable Patty Burger|1|882|480|Spiced spring vegetable patty in panko crumbs, coleslaw and cheese|||850|G,D,E
Awesome Chicken Burger|0|1528|440|Emmenthal, onion jam, gherkins, barbeque relish|gourmet-burger||1050|G,D,E
Lamb Burger|0|2042|580|Sharp cheddar, pickled red cabbage, mint relish|||1150|G,D,E
Kolkata's Kathi Roll|1|1002|320|Indian wrap, vegetable and paneer. Also with chicken|||850|G,D
Crisp French Fries or Potato Wedges|1|1116|250|Golden and crisp|||495|`},
 {id:'main', name:'Main Course', icon:'cloche', items:`
Thai Red, Green or Massaman Curry|1|617|570|With steamed rice. Vegetable, fish, prawn or chicken|thai-green-curry|1|1250|F,S
Stir Fried Tofu|1|650|480|Broccoli, white fungus and shiitake with soy ginger, crispy fried garlic||1|1250|Y,Se
Thai Steamed Fish|0|641|420|Bok choy, Thai spices and chilli lime broth||1|1450|F
Crumb Fried Fish and Chips|0|890|440|Tartare sauce, lemon|fish-and-chips||1450|G,D,E,F
Grilled Fish|0|860|400|Vegetable batons, parsley potatoes and lemon caper sauce|||1450|F
Indonesian Nasi Goreng|0|985|560|Fried egg and chicken satay|nasi-goreng|1|1450|G,E,P,Y
Stir Fry Shrimp|0|593|490|Hot black bean sauce||1|1495|S,Y
Stir-Fried Chicken|0|1184|560|Hot garlic sauce||1|1450|Y
Herb Marinated Roast Chicken|0|761|510|Garlic mash and mushroom ragout|||1450|D
Grilled Chicken Breast|0|730|300|Vegetable confit, barley risotto, morel jus|||1450|D
Wok Fried Rice or Noodles|1|801|410|Vegetable, prawn or chicken||1|1250|G,S,Y
XO Prawn Fried Rice|0|650|480|XO sauce, wok-tossed prawns||1|1395|S,Y`},
 {id:'indian', name:'Indian Main Course', icon:'lotus', items:`
Murgh Makhanwala|0|774|350|Chicken tikka in tomato and butter gravy with fenugreek|butter-chicken||1195|D
Dal Makhani|1|750|320|Slow cooked black lentil|dal-makhani||795|D
Paneer Tikka Masala|1|712|350|Clay oven cooked cottage cheese with onion and tomato|paneer-butter-masala|1|925|D
Lamb Roganjosh|0|799|350|Kashmiri delicacy of tender lamb|rogan-josh|1|1295|D
Hyderabadi Dum Biryani|0|1012|650|Basmati and chicken in a dough-sealed clay pot with aromatic spices. Also vegetable or lamb|biryani|1|1395|D
Bhindi Do Pyaza|1|413|300|Okra stir fried with onion||1|925|
Baingan Ka Bhartha|1|395|320|Clay oven roasted aubergine with onion, tomato and Indian spice||1|925|
Khumb Makai Palak|1|413|300|Mushroom and corn in spinach gravy|||925|D
Kadhai Paneer|1|712|330|Cottage cheese stir fried with onion, capsicum and tomato||1|925|D
Subz Nizami Handi|1|424|320|Melange of vegetables flavoured with Indian spices|||925|D
Meen Moilee|0|890|300|Kerala style fish curry with coconut milk and curry leaves|||1350|D,F
Kadhai Jhinga|0|1003|300|Stir fry shrimps with bell pepper, onion, tomato and pounded spices||1|1495|S
Chicken Changezi|0|950|420|Char grilled chicken with onion, tomato, yoghurt, saffron and cashew gravy|||1195|D,N
Chicken Chettinad|0|1000|400|Roasted chettinad spices, black pepper, curry leaves||1|1195|
Murgh Handi Korma|0|966|300|Rich cashewnut, brown onion and yoghurt gravy|||1195|D,N
Home-Style Chicken Curry|0|494|420|Just like home|||1195|
Hyderabadi Bhuna Gosht|0|671|300|Slow cooked lamb in brown onion gravy with ginger, coriander and mint||1|1295|
Chettinad Prawn Biryani|0|1100|600|Fragrant rice, chettinad spiced prawns||1|1595|D,S
Yellow Dal|1|445|350|Tempered arhar dal||1|650|
Subz Pulao|1|600|420|Fragrant vegetable rice|||595|
Vegetable Khichdi|1|571|350|Comforting rice and lentils|||650|
Steamed Rice|1|390|300|Basmati|||450|
Indian Breads|1|300|207|Tandoori roti, laccha paratha, naan, butter naan, missi roti|||225|G,D
Kulcha|1|500|180|Paneer, aloo or aloo pyaz|||325|G,D
Artisanal Naan|1|400|150|Cheese, zaatar, cheddar and jalapeño, mushroom and olive|||350|G,D`},
 {id:'dessert', name:'Dessert', icon:'drop', items:`
Soft Centered Hot Chocolate Pudding|0|586|250|With vanilla ice cream|chocolate-lava-cake||595|G,D,E
Coconut & Lime Crème Brûlée|0|250|250|Torched sugar crust, coconut and lime|creme-brulee||595|D,E
Blue Berry Cheese Cake|0|1100|250|Baked cheesecake, blueberry compote|blueberry-cheesecake||695|G,D,E
Gulab Jamun|1|450|250|Deep-fried cottage cheese dumplings in sugar syrup|gulab-jamun||450|D
Mango Kulfi|1|1100|350|Mango and condensed milk ice cream, served with coconut kheer|kulfi||595|D,N
Sugar Free Tiramisu|0|393|180|Mascarpone, espresso, cocoa|||595|G,D,E
Crème Caramel|0|295|180|Gluten free|||595|D,E
Salted Mocha Opera|0|1000|250|Gluten free|||595|G,D,E
Apple and Cinnamon Tart|1|1125|400|With vanilla ice cream|||595|G,D,E
Dark Chocolate Mousse|0|1110|230|Raspberry coulis|||595|D,E
Death By Chocolate|1|586|250|Hot molten chocolate cake with vanilla ice cream, chocolate chips|||695|G,D,E
Banana Boat Sundae|1|195|210|Strawberry, vanilla and chocolate ice cream over banana with mango compote|||595|D
Caramelita|1|275|180|Vanilla ice cream, caramel sauce and toasted cashew|||595|D,E,N
Moong Dal Halwa|1|455|250|Moong dal lentil pudding|||495|D,N
Rasmalai|1|480|200|Poached cow milk dumpling, saffron milk, pistachio|||495|D,N
Fruit Platter|1|||Seasonal fruits|||650|`}
].map(c=>({...c, items:c.items.trim().split('\n').map((l,i)=>{const[n,v,k,g,d,img,s,p,al]=l.split('|');return{id:c.id+i,cat:c.id,name:n,veg:v==='1',kcal:k,g,desc:d,img,spicy:s==='1',price:+p||0,al:al?al.split(','):[]}})}));
