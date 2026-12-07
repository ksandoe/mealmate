-- =============================================================
-- MealMate Prototype 3 - Seed Data
-- Realistic test data honoring all FKs (Spec-3 model).
-- Uses fixed UUIDs so the file is readable and re-runnable.
--
-- Demo logins (bcrypt-hashed passwords):
--   alex / alex@student.csuchico.edu   / password123
--   jordan / jordan@student.csuchico.edu / wildcat2026
--   sam / sam@student.csuchico.edu     / student1
-- =============================================================

BEGIN;

-- -------------------------------------------------------------
-- User accounts (3 demo students)
-- saved_dietary_preferences is a string array per Spec 3 and may
-- contain custom tags (e.g. 'no-mushrooms').
-- -------------------------------------------------------------
INSERT INTO user_account
  (user_id, username, email, password_hash, phone_number,
   saved_dietary_preferences, equipment_preferences) VALUES
  ('a1111111-1111-4111-8111-111111111111',
   'alex', 'alex@student.csuchico.edu',
   '$2b$10$N2tAv4ne5.24BgSGIhBKgeYELTXzH0kbMdmRj2/tXV/btQARSxKka',  -- password123
   '530-555-0101',
   '{vegetarian}', 'microwave,stove'),
  ('a2222222-2222-4222-8222-222222222222',
   'jordan', 'jordan@student.csuchico.edu',
   '$2b$10$IZHeLFKsqRks32rUF2cY5eFdY2tf1g0zeCV8MI.SpcuokmtCcv2CS',  -- wildcat2026
   NULL,
   '{gluten-free,nut-free}', 'air-fryer,stove'),
  ('a3333333-3333-4333-8333-333333333333',
   'sam', 'sam@student.csuchico.edu',
   '$2b$10$yUekDfVgyEvikU7oqN0LReSg5k4BAhnjqRUf3l5vr1MC5m8KDuY0O',  -- student1
   '530-555-0177',
   '{no-mushrooms}', 'microwave');

-- -------------------------------------------------------------
-- Recipes (5 cheap dorm meals; image_url points at local assets
-- served by the client under /images/recipes/)
-- -------------------------------------------------------------
INSERT INTO preset_recipe
  (recipe_id, recipe_name, image_url, step_instructions,
   prep_time_minutes, cook_time_minutes, required_appliances,
   dietary_tags, portion_estimated_cost) VALUES
  ('b1111111-1111-4111-8111-111111111111',
   'Microwave Scrambled Eggs',
   '/images/recipes/scrambled-eggs.svg',
   '1. Crack eggs into a microwave-safe mug and beat with a fork.
2. Stir in a splash of milk, salt, and pepper.
3. Microwave 60 seconds, stir, then microwave 30-45 more seconds until set.
4. Top with shredded cheese and let it melt.',
   2, 3, 'microwave', 'vegetarian,gluten-free,nut-free', 1.10),

  ('b2222222-2222-4222-8222-222222222222',
   'Stovetop Rice and Bean Bowl',
   '/images/recipes/rice-bean-bowl.svg',
   '1. Cook rice according to package directions.
2. Heat oil in a pan, add drained black beans and a spoonful of salsa.
3. Simmer 5 minutes, season with salt.
4. Serve beans over rice, top with cheese and extra salsa.',
   5, 20, 'stove', 'vegetarian,gluten-free,nut-free', 1.80),

  ('b3333333-3333-4333-8333-333333333333',
   'Air Fryer Chicken Quesadilla',
   '/images/recipes/chicken-quesadilla.svg',
   '1. Slice chicken breast into strips, season with salt and pepper.
2. Air fry chicken at 380F for 10-12 minutes until cooked through.
3. Layer chicken, cheese, and salsa between two tortillas.
4. Air fry 3-4 minutes until crispy and cheese melts. Slice and serve.',
   10, 14, 'air-fryer', 'nut-free', 2.90),

  ('b4444444-4444-4444-8444-444444444444',
   'Peanut Butter Banana Oatmeal',
   '/images/recipes/pb-oatmeal.svg',
   '1. Combine oats and milk in a microwave-safe bowl.
2. Microwave 2-3 minutes, stirring halfway.
3. Top with sliced banana, a spoonful of peanut butter, and a drizzle of honey.',
   3, 3, 'microwave', 'vegetarian,gluten-free', 0.95),

  ('b5555555-5555-4555-8555-555555555555',
   'Garlic Parmesan Pasta',
   '/images/recipes/garlic-pasta.svg',
   '1. Boil spaghetti in salted water until al dente; reserve a cup of pasta water.
2. Melt butter in a pan, saute minced garlic 1 minute.
3. Toss pasta in the garlic butter with a splash of pasta water.
4. Finish with parmesan, salt, and pepper.',
   5, 15, 'stove', 'vegetarian,nut-free', 1.60);

-- -------------------------------------------------------------
-- Nutritional data (1 row per recipe, 1:1) - unchanged
-- -------------------------------------------------------------
INSERT INTO nutritional_data
  (nutrition_id, recipe_id, calories, protein_grams, carbs_grams, fat_grams) VALUES
  ('c1111111-1111-4111-8111-111111111111', 'b1111111-1111-4111-8111-111111111111', 320, 20, 3, 24),
  ('c2222222-2222-4222-8222-222222222222', 'b2222222-2222-4222-8222-222222222222', 450, 15, 75, 9),
  ('c3333333-3333-4333-8333-333333333333', 'b3333333-3333-4333-8333-333333333333', 520, 35, 40, 22),
  ('c4444444-4444-4444-8444-444444444444', 'b4444444-4444-4444-8444-444444444444', 410, 14, 60, 15),
  ('c5555555-5555-4555-8555-555555555555', 'b5555555-5555-4555-8555-555555555555', 480, 14, 70, 16);

-- -------------------------------------------------------------
-- Recipe ingredients (join table; is_staple = staple bypass)
-- -------------------------------------------------------------
INSERT INTO recipe_ingredient (recipe_id, ingredient_name, is_staple) VALUES
  ('b1111111-1111-4111-8111-111111111111', 'eggs',             FALSE),
  ('b1111111-1111-4111-8111-111111111111', 'milk',             FALSE),
  ('b1111111-1111-4111-8111-111111111111', 'shredded cheese',  FALSE),
  ('b1111111-1111-4111-8111-111111111111', 'butter',           TRUE),
  ('b1111111-1111-4111-8111-111111111111', 'salt',             TRUE),
  ('b1111111-1111-4111-8111-111111111111', 'pepper',           TRUE),
  ('b2222222-2222-4222-8222-222222222222', 'rice',             FALSE),
  ('b2222222-2222-4222-8222-222222222222', 'black beans',      FALSE),
  ('b2222222-2222-4222-8222-222222222222', 'salsa',            FALSE),
  ('b2222222-2222-4222-8222-222222222222', 'shredded cheese',  FALSE),
  ('b2222222-2222-4222-8222-222222222222', 'oil',              TRUE),
  ('b2222222-2222-4222-8222-222222222222', 'salt',             TRUE),
  ('b3333333-3333-4333-8333-333333333333', 'chicken breast',   FALSE),
  ('b3333333-3333-4333-8333-333333333333', 'flour tortillas',  FALSE),
  ('b3333333-3333-4333-8333-333333333333', 'shredded cheese',  FALSE),
  ('b3333333-3333-4333-8333-333333333333', 'salsa',            FALSE),
  ('b3333333-3333-4333-8333-333333333333', 'oil',              TRUE),
  ('b3333333-3333-4333-8333-333333333333', 'salt',             TRUE),
  ('b3333333-3333-4333-8333-333333333333', 'pepper',           TRUE),
  ('b4444444-4444-4444-8444-444444444444', 'rolled oats',      FALSE),
  ('b4444444-4444-4444-8444-444444444444', 'milk',             FALSE),
  ('b4444444-4444-4444-8444-444444444444', 'peanut butter',    FALSE),
  ('b4444444-4444-4444-8444-444444444444', 'banana',           FALSE),
  ('b4444444-4444-4444-8444-444444444444', 'honey',            FALSE),
  ('b5555555-5555-4555-8555-555555555555', 'spaghetti',        FALSE),
  ('b5555555-5555-4555-8555-555555555555', 'garlic',           FALSE),
  ('b5555555-5555-4555-8555-555555555555', 'parmesan cheese',  FALSE),
  ('b5555555-5555-4555-8555-555555555555', 'butter',           TRUE),
  ('b5555555-5555-4555-8555-555555555555', 'salt',             TRUE),
  ('b5555555-5555-4555-8555-555555555555', 'pepper',           TRUE);

-- -------------------------------------------------------------
-- Pantry contents (5 rows across two users, with food_category)
-- -------------------------------------------------------------
INSERT INTO pantry_ingredient
  (pantry_item_id, user_id, ingredient_name, quantity_status, food_category) VALUES
  ('d1111111-1111-4111-8111-111111111111', 'a1111111-1111-4111-8111-111111111111', 'eggs',           'plenty',          'Protein'),
  ('d2222222-2222-4222-8222-222222222222', 'a1111111-1111-4111-8111-111111111111', 'milk',           'running low',     'Dairy'),
  ('d3333333-3333-4333-8333-333333333333', 'a1111111-1111-4111-8111-111111111111', 'rolled oats',    'half a canister', 'Carbs'),
  ('d4444444-4444-4444-8444-444444444444', 'a2222222-2222-4222-8222-222222222222', 'chicken breast', 'two pieces',      'Protein'),
  ('d5555555-5555-4555-8555-555555555555', 'a2222222-2222-4222-8222-222222222222', 'salsa',          'almost empty',    'Produce');

-- -------------------------------------------------------------
-- Grocery lists (5 rows across two users)
-- -------------------------------------------------------------
INSERT INTO grocery_list_item
  (list_item_id, user_id, item_name, is_checked) VALUES
  ('f1111111-1111-4111-8111-111111111111', 'a1111111-1111-4111-8111-111111111111', 'rice',            FALSE),
  ('f2222222-2222-4222-8222-222222222222', 'a1111111-1111-4111-8111-111111111111', 'salsa',           TRUE),
  ('f3333333-3333-4333-8333-333333333333', 'a1111111-1111-4111-8111-111111111111', 'black beans',     FALSE),
  ('f4444444-4444-4444-8444-444444444444', 'a2222222-2222-4222-8222-222222222222', 'flour tortillas', FALSE),
  ('f5555555-5555-4555-8555-555555555555', 'a2222222-2222-4222-8222-222222222222', 'shredded cheese', TRUE);

-- -------------------------------------------------------------
-- Saved recipes (alex bookmarked the oatmeal + eggs)
-- -------------------------------------------------------------
INSERT INTO saved_recipe (user_id, recipe_id) VALUES
  ('a1111111-1111-4111-8111-111111111111', 'b4444444-4444-4444-8444-444444444444'),
  ('a1111111-1111-4111-8111-111111111111', 'b1111111-1111-4111-8111-111111111111');

-- -------------------------------------------------------------
-- Mock deals (5 rows across Chico-area campus stores) - unchanged
-- -------------------------------------------------------------
INSERT INTO mock_deal
  (deal_id, store_name, item_name, sale_price, regular_price, expiration_date_string) VALUES
  ('e1111111-1111-4111-8111-111111111111', 'WinCo',           'eggs',             2.49, 3.29, 'ends Sunday'),
  ('e2222222-2222-4222-8222-222222222222', 'Safeway',         'shredded cheese',  1.99, 2.99, 'ends Saturday'),
  ('e3333333-3333-4333-8333-333333333333', 'Grocery Outlet',  'black beans',      0.89, 1.29, 'while supplies last'),
  ('e4444444-4444-4444-8444-444444444444', 'Campus Market',   'flour tortillas',  2.19, 2.79, 'ends Friday'),
  ('e5555555-5555-4555-8555-555555555555', 'WinCo',           'rolled oats',      1.49, 1.99, 'ends Sunday');

COMMIT;
