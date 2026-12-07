-- =============================================================
-- MealMate Prototype 3 - Database Schema
-- Implements the Analyst's FINAL domain model (Specification 3):
--   Local_Profile -> User_Account (auth credentials)
--   Pantry_Ingredient gains food_category, FK renamed to user_id
--   Preset_Recipe gains image_url; estimated_cost renamed to
--     portion_estimated_cost (pro-rated portion pricing)
--   saved_recipe added for the "Saved Recipes" nav tab (not in the
--     Analyst's entity list - required by the Skeleton's bottom nav)
-- Safe to re-run: drops and recreates all tables.
--
-- Run order: 01_schema.sql -> 02_seed.sql -> (optional) 03_policies.sql
-- =============================================================

BEGIN;

-- Drop in reverse dependency order so re-runs are clean.
DROP TABLE IF EXISTS saved_recipe CASCADE;
DROP TABLE IF EXISTS recipe_ingredient CASCADE;
DROP TABLE IF EXISTS nutritional_data CASCADE;
DROP TABLE IF EXISTS grocery_list_item CASCADE;
DROP TABLE IF EXISTS pantry_ingredient CASCADE;
DROP TABLE IF EXISTS mock_deal CASCADE;
DROP TABLE IF EXISTS preset_recipe CASCADE;
DROP TABLE IF EXISTS user_account CASCADE;
DROP TABLE IF EXISTS local_profile CASCADE;   -- Spec-2 table, dropped on upgrade

-- -------------------------------------------------------------
-- User_Account: authenticated student profile (replaces
-- Spec-2's Local_Profile). saved_dietary_preferences is a string
-- array and may include custom user-added tags.
-- -------------------------------------------------------------
CREATE TABLE user_account (
  user_id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  username                   TEXT NOT NULL UNIQUE,
  email                      TEXT NOT NULL UNIQUE,
  password_hash              TEXT NOT NULL,
  phone_number               TEXT,                       -- optional
  saved_dietary_preferences  TEXT[] NOT NULL DEFAULT '{}',
  equipment_preferences      TEXT,                       -- comma-separated: 'microwave,stove'
  created_at                 TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- -------------------------------------------------------------
-- Preset_Recipe: master list of pre-loaded recipes.
-- image_url renders the dish photo on recipe cards.
-- portion_estimated_cost = pro-rated cost of the exact ingredient
-- amounts the recipe needs (e.g. 2 eggs, not a dozen) - replaces
-- Spec-2's estimated_cost per the Portion-Based Cost rule.
-- -------------------------------------------------------------
CREATE TABLE preset_recipe (
  recipe_id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  recipe_name            TEXT NOT NULL,
  image_url              TEXT,                -- e.g. /images/recipes/scrambled-eggs.svg
  step_instructions      TEXT NOT NULL,
  prep_time_minutes      INTEGER NOT NULL CHECK (prep_time_minutes >= 0),
  cook_time_minutes      INTEGER NOT NULL CHECK (cook_time_minutes >= 0),
  required_appliances    TEXT NOT NULL,       -- comma-separated
  dietary_tags           TEXT,                -- comma-separated
  portion_estimated_cost DECIMAL(6,2) CHECK (portion_estimated_cost >= 0)
);

-- -------------------------------------------------------------
-- Nutritional_Data: exactly one macro/calorie block per recipe
-- (1:1 enforced by UNIQUE on recipe_id). Unchanged from Spec 2.
-- -------------------------------------------------------------
CREATE TABLE nutritional_data (
  nutrition_id  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  recipe_id     UUID NOT NULL UNIQUE REFERENCES preset_recipe(recipe_id) ON DELETE CASCADE,
  calories      INTEGER NOT NULL CHECK (calories >= 0),
  protein_grams INTEGER NOT NULL DEFAULT 0 CHECK (protein_grams >= 0),
  carbs_grams   INTEGER NOT NULL DEFAULT 0 CHECK (carbs_grams >= 0),
  fat_grams     INTEGER NOT NULL DEFAULT 0 CHECK (fat_grams >= 0)
);

-- -------------------------------------------------------------
-- Pantry_Ingredient: plain-text ingredient names in a user's
-- virtual fridge. food_category supports the category sort on
-- the Manage Food screen (Protein, Carbs, Dairy, Produce, Other).
--
-- Business rule "Combining Duplicates": unique index on
-- (user_id, lower(ingredient_name)); API INSERTs ON CONFLICT-style.
-- -------------------------------------------------------------
CREATE TABLE pantry_ingredient (
  pantry_item_id  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID NOT NULL REFERENCES user_account(user_id) ON DELETE CASCADE,
  ingredient_name TEXT NOT NULL,
  quantity_status TEXT,                     -- numeric count or 'unspecified' free text
  food_category   TEXT NOT NULL DEFAULT 'Other',
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX pantry_ingredient_unique_name_per_user
  ON pantry_ingredient (user_id, lower(ingredient_name));

CREATE INDEX pantry_ingredient_user_idx
  ON pantry_ingredient (user_id);

-- -------------------------------------------------------------
-- Grocery_List_Item: shopping checklist rows owned by a user.
-- "Waiting on Checkout": is_checked only marks the item; the API
-- copies checked rows into pantry_ingredient on Done Shopping.
-- -------------------------------------------------------------
CREATE TABLE grocery_list_item (
  list_item_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      UUID NOT NULL REFERENCES user_account(user_id) ON DELETE CASCADE,
  item_name    TEXT NOT NULL,
  is_checked   BOOLEAN NOT NULL DEFAULT FALSE,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX grocery_list_item_unique_name_per_user
  ON grocery_list_item (user_id, lower(item_name));

CREATE INDEX grocery_list_item_user_idx
  ON grocery_list_item (user_id);

-- -------------------------------------------------------------
-- recipe_ingredient: physical join for the Preset_Recipe <->
-- Pantry_Ingredient M:N (matched by lower() name).
-- is_staple implements the "Roommate Staple Bypass".
-- Unchanged from Spec 2.
-- -------------------------------------------------------------
CREATE TABLE recipe_ingredient (
  recipe_id       UUID NOT NULL REFERENCES preset_recipe(recipe_id) ON DELETE CASCADE,
  ingredient_name TEXT NOT NULL,
  is_staple       BOOLEAN NOT NULL DEFAULT FALSE,
  PRIMARY KEY (recipe_id, ingredient_name)
);

CREATE INDEX recipe_ingredient_name_idx
  ON recipe_ingredient (lower(ingredient_name));

-- -------------------------------------------------------------
-- saved_recipe: bookmarked recipes per user, backing the
-- "Saved Recipes" bottom-nav tab.
-- -------------------------------------------------------------
CREATE TABLE saved_recipe (
  user_id    UUID NOT NULL REFERENCES user_account(user_id) ON DELETE CASCADE,
  recipe_id  UUID NOT NULL REFERENCES preset_recipe(recipe_id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, recipe_id)
);

-- -------------------------------------------------------------
-- Mock_Deal: static campus-store deals (unchanged from Spec 2).
-- The Pantry_Ingredient <-> Mock_Deal M:N is resolved at query
-- time by name matching (lower(item_name) = lower(ingredient_name)).
-- -------------------------------------------------------------
CREATE TABLE mock_deal (
  deal_id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  store_name             TEXT NOT NULL,
  item_name              TEXT NOT NULL,
  sale_price             DECIMAL(6,2) NOT NULL CHECK (sale_price >= 0),
  regular_price          DECIMAL(6,2) NOT NULL CHECK (regular_price >= sale_price),
  expiration_date_string TEXT             -- e.g. 'ends Sunday', per Analyst's string type
);

CREATE INDEX mock_deal_item_name_idx
  ON mock_deal (lower(item_name));

COMMIT;
