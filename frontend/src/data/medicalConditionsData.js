export const DEFAULT_CONDITIONS = [
  {
    id: 1,
    name: "Type 2 Diabetes / Prediabetes",
    category: "Endocrine & Metabolic",
    icdCode: "E11",
    description: "Impaired glucose tolerance and insulin resistance requiring low-glycemic, complex-carbohydrate meal spacing.",
    dietaryRestrictions: "Eliminate refined sugar, sweet beverages, and polished white rice/maida; space carbohydrates evenly across meals.",
    foodsToAvoid: "Sugary drinks, fruit juices, refined flour (maida), white bread, deep-fried sweets",
    recommendedFoods: "Ragi, jowar, foxtail millet, moong dal, methi seeds, palak, karela, raw salad greens",
    recommendedAlternatives: "Steel-cut oats or ragi dosa instead of maida paratha; stevia or whole guava instead of sweets.",
    clinicalGuidelines: "Pair every carbohydrate source with 15-20g fiber/protein to blunt postprandial glucose excursions."
  },
  {
    id: 2,
    name: "Hypertension / Cardiovascular",
    category: "Cardiovascular",
    icdCode: "I10",
    description: "Elevated arterial blood pressure managed with DASH potassium-rich whole foods and strict sodium reduction.",
    dietaryRestrictions: "Cap dietary sodium below 1,500–1,800 mg/day; eliminate pickles, papads, and ultra-processed salt snacks.",
    foodsToAvoid: "Table salt excess, achar/pickles, papads, salted namkeen, canned soups, cured meats",
    recommendedFoods: "Lauki, bananas, tender coconut water, sweet potatoes, unsalted roasted chana, fresh coriander & lemon",
    recommendedAlternatives: "Lemon juice, roasted jeera powder, and ginger-garlic tempering instead of excess salt.",
    clinicalGuidelines: "Monitor home blood pressure weekly alongside potassium/magnesium intake."
  },
  {
    id: 3,
    name: "Chronic Kidney Disease (CKD)",
    category: "Renal Care",
    icdCode: "N18",
    description: "Reduced glomerular filtration requiring careful management of sodium, potassium, phosphorus, and moderated protein.",
    dietaryRestrictions: "Strict low-sodium (<1,800 mg/day), avoid excess protein loading (>0.8 g/kg unless dialysis-cleared), leach high-potassium vegetables.",
    foodsToAvoid: "High-sodium chutneys/pickles, processed cheese, colas, excess dry fruits/nuts, concentrated meat broths",
    recommendedFoods: "White/red cabbage, lauki (bottle gourd), parwal, apples, controlled thin moong dal, phulka",
    recommendedAlternatives: "Leach potatoes/root vegetables by soaking and discarding boiling water; flavor with herbs.",
    clinicalGuidelines: "Follow attending nephrologist fluid and electrolyte limits strictly."
  },
  {
    id: 4,
    name: "PCOS / Insulin Resistance",
    category: "Endocrine",
    icdCode: "E28.2",
    description: "Hormonal and insulin signaling imbalance improved by anti-inflammatory whole foods and steady protein.",
    dietaryRestrictions: "Avoid high-GI refined snacks; prioritize omega-3 fats, high soluble fiber, and adequate lean protein.",
    foodsToAvoid: "Refined bakery snacks, sugary coffee drinks, deep-fried farsan, sweetened yogurt",
    recommendedFoods: "Sprouted moong, roasted flaxseeds, walnuts, besan chilla, dahi, spearmint tea, leafy greens",
    recommendedAlternatives: "Besan or moong dal chilla instead of white bread toast; buttermilk instead of packaged shakes.",
    clinicalGuidelines: "Maintain consistent meal timings and avoid skipped meals."
  },
  {
    id: 5,
    name: "Hyperlipidemia / Elevated LDL",
    category: "Cardiovascular",
    icdCode: "E78",
    description: "Elevated LDL cholesterol managed by soluble fiber (isabgol/oats), nuts, and minimizing trans/saturated fats.",
    dietaryRestrictions: "Limit saturated fat <7% of calories; strictly avoid hydrogenated vanaspati and repeated frying oils.",
    foodsToAvoid: "Hydrogenated vanaspati ghee, excess butter, deep-fried pakoras, full-fat cream, pastries",
    recommendedFoods: "Isabgol, roasted makhana, walnuts, ground flaxseeds, cold-pressed mustard oil, apples",
    recommendedAlternatives: "Cold-pressed mustard oil in measured amounts instead of vanaspati; roasted chana instead of fried sev.",
    clinicalGuidelines: "Correlate saturated fat intake with quarterly lipid panels."
  },
  {
    id: 6,
    name: "Celiac Disease / Gluten Sensitivity",
    category: "Gastrointestinal",
    icdCode: "K90.0",
    description: "Autoimmune enteropathy triggered by gluten requiring complete elimination of wheat, barley, and rye.",
    dietaryRestrictions: "100% Gluten-Free diet (zero wheat, maida, sooji, barley, rye, or cross-contaminated grains).",
    foodsToAvoid: "Wheat roti, maida bread, semolina (sooji), standard soy sauce, barley malt",
    recommendedFoods: "Jowar, bajra, ragi, rice, moong/toor dal, quinoa, fresh vegetables and fruits",
    recommendedAlternatives: "Jowar/bajra bhakri instead of wheat roti; tamari instead of wheat-fermented soy sauce.",
    clinicalGuidelines: "Ensure zero cross-contamination in utensils and monitor ferritin, vitamin D, and zinc."
  }
];

