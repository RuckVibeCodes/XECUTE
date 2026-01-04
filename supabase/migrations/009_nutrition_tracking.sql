-- Migration: Nutrition Tracking
-- Adds meal logging, food database caching, dietary preferences, and meal planning

-- =============================================
-- DIETARY PREFERENCES
-- =============================================
CREATE TABLE public.dietary_preferences (
  user_id UUID PRIMARY KEY REFERENCES public.users(id) ON DELETE CASCADE,

  -- Diet type (mutually exclusive)
  diet_type TEXT CHECK (diet_type IN ('none', 'vegetarian', 'vegan', 'pescatarian', 'keto', 'paleo')) DEFAULT 'none',

  -- Restrictions (can have multiple)
  is_dairy_free BOOLEAN NOT NULL DEFAULT false,
  is_gluten_free BOOLEAN NOT NULL DEFAULT false,
  is_nut_free BOOLEAN NOT NULL DEFAULT false,
  is_soy_free BOOLEAN NOT NULL DEFAULT false,
  is_egg_free BOOLEAN NOT NULL DEFAULT false,
  is_shellfish_free BOOLEAN NOT NULL DEFAULT false,
  is_low_sodium BOOLEAN NOT NULL DEFAULT false,
  is_halal BOOLEAN NOT NULL DEFAULT false,
  is_kosher BOOLEAN NOT NULL DEFAULT false,

  -- Custom restrictions/notes
  custom_restrictions TEXT[],

  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- =============================================
-- FOODS (cached from APIs)
-- =============================================
CREATE TABLE public.foods (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  -- External identifiers
  open_food_facts_id TEXT UNIQUE, -- barcode
  usda_id TEXT UNIQUE,

  -- Basic info
  name TEXT NOT NULL,
  brand TEXT,
  barcode TEXT,

  -- Nutrition per serving
  serving_size DECIMAL NOT NULL DEFAULT 100,
  serving_unit TEXT NOT NULL DEFAULT 'g', -- g, ml, oz, etc.

  calories DECIMAL NOT NULL DEFAULT 0,
  protein_g DECIMAL NOT NULL DEFAULT 0,
  carbs_g DECIMAL NOT NULL DEFAULT 0,
  fat_g DECIMAL NOT NULL DEFAULT 0,
  fiber_g DECIMAL,
  sugar_g DECIMAL,
  sodium_mg DECIMAL,

  -- Categories for filtering
  food_category TEXT, -- dairy, meat, vegetable, grain, etc.

  -- Diet compatibility flags (cached from ingredients)
  is_vegetarian BOOLEAN,
  is_vegan BOOLEAN,
  is_gluten_free BOOLEAN,
  is_dairy_free BOOLEAN,

  -- Metadata
  image_url TEXT,
  source TEXT NOT NULL CHECK (source IN ('open_food_facts', 'usda', 'custom')),

  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Index for searching foods
CREATE INDEX idx_foods_name ON public.foods USING gin(to_tsvector('english', name));
CREATE INDEX idx_foods_barcode ON public.foods(barcode) WHERE barcode IS NOT NULL;

-- =============================================
-- CUSTOM FOODS (user-created)
-- =============================================
CREATE TABLE public.custom_foods (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,

  name TEXT NOT NULL,
  brand TEXT,

  -- Nutrition per serving
  serving_size DECIMAL NOT NULL DEFAULT 100,
  serving_unit TEXT NOT NULL DEFAULT 'g',

  calories DECIMAL NOT NULL DEFAULT 0,
  protein_g DECIMAL NOT NULL DEFAULT 0,
  carbs_g DECIMAL NOT NULL DEFAULT 0,
  fat_g DECIMAL NOT NULL DEFAULT 0,
  fiber_g DECIMAL,
  sugar_g DECIMAL,
  sodium_mg DECIMAL,

  -- Sharing
  is_public BOOLEAN NOT NULL DEFAULT false,

  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_custom_foods_user ON public.custom_foods(user_id);

-- =============================================
-- FOOD LOGS (daily entries)
-- =============================================
CREATE TABLE public.food_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,

  log_date DATE NOT NULL,
  meal_type TEXT NOT NULL CHECK (meal_type IN ('breakfast', 'lunch', 'dinner', 'snack')),

  -- Food reference (one of these should be set)
  food_id UUID REFERENCES public.foods(id) ON DELETE SET NULL,
  custom_food_id UUID REFERENCES public.custom_foods(id) ON DELETE SET NULL,

  -- Denormalized food info (in case food is deleted)
  food_name TEXT NOT NULL,
  food_brand TEXT,

  -- Amount consumed
  servings DECIMAL NOT NULL DEFAULT 1,
  serving_size DECIMAL NOT NULL,
  serving_unit TEXT NOT NULL DEFAULT 'g',

  -- Actual nutrition consumed (serving * servings)
  calories DECIMAL NOT NULL,
  protein_g DECIMAL NOT NULL,
  carbs_g DECIMAL NOT NULL,
  fat_g DECIMAL NOT NULL,
  fiber_g DECIMAL,

  -- Quick entry (no food reference)
  is_quick_entry BOOLEAN NOT NULL DEFAULT false,

  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_food_logs_user_date ON public.food_logs(user_id, log_date DESC);
CREATE INDEX idx_food_logs_meal ON public.food_logs(user_id, log_date, meal_type);

-- =============================================
-- DAILY NUTRITION SUMMARY
-- =============================================
CREATE TABLE public.daily_nutrition (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  summary_date DATE NOT NULL,

  -- Actual totals (calculated from food_logs)
  total_calories DECIMAL NOT NULL DEFAULT 0,
  total_protein_g DECIMAL NOT NULL DEFAULT 0,
  total_carbs_g DECIMAL NOT NULL DEFAULT 0,
  total_fat_g DECIMAL NOT NULL DEFAULT 0,
  total_fiber_g DECIMAL DEFAULT 0,

  -- Targets for the day (snapshot from user's macros)
  target_calories INTEGER NOT NULL,
  target_protein_g INTEGER NOT NULL,
  target_carbs_g INTEGER NOT NULL,
  target_fat_g INTEGER NOT NULL,

  -- Goal tracking
  protein_target_hit BOOLEAN NOT NULL DEFAULT false,
  calories_within_range BOOLEAN NOT NULL DEFAULT false, -- within ±10%

  -- Notes
  notes TEXT,

  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),

  UNIQUE(user_id, summary_date)
);

CREATE INDEX idx_daily_nutrition_user_date ON public.daily_nutrition(user_id, summary_date DESC);

-- =============================================
-- FAVORITE FOODS (quick access)
-- =============================================
CREATE TABLE public.favorite_foods (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,

  food_id UUID REFERENCES public.foods(id) ON DELETE CASCADE,
  custom_food_id UUID REFERENCES public.custom_foods(id) ON DELETE CASCADE,

  -- Default serving when adding
  default_servings DECIMAL NOT NULL DEFAULT 1,

  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),

  -- Must have one food reference
  CONSTRAINT favorite_food_reference CHECK (
    (food_id IS NOT NULL AND custom_food_id IS NULL) OR
    (food_id IS NULL AND custom_food_id IS NOT NULL)
  ),

  UNIQUE(user_id, food_id),
  UNIQUE(user_id, custom_food_id)
);

CREATE INDEX idx_favorite_foods_user ON public.favorite_foods(user_id, sort_order);

-- =============================================
-- MEAL PLANS
-- =============================================
CREATE TABLE public.meal_plans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,

  week_start_date DATE NOT NULL,

  -- Target macros for the plan
  target_calories INTEGER NOT NULL,
  target_protein_g INTEGER NOT NULL,
  target_carbs_g INTEGER NOT NULL,
  target_fat_g INTEGER NOT NULL,

  -- Shopping list (generated by AI)
  shopping_list JSONB DEFAULT '[]'::jsonb,

  status TEXT NOT NULL CHECK (status IN ('draft', 'active', 'completed', 'archived')) DEFAULT 'draft',

  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_meal_plans_user_status ON public.meal_plans(user_id, status);
CREATE INDEX idx_meal_plans_week ON public.meal_plans(user_id, week_start_date);

-- =============================================
-- MEAL PLAN ITEMS
-- =============================================
CREATE TABLE public.meal_plan_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  meal_plan_id UUID NOT NULL REFERENCES public.meal_plans(id) ON DELETE CASCADE,

  plan_date DATE NOT NULL,
  meal_type TEXT NOT NULL CHECK (meal_type IN ('breakfast', 'lunch', 'dinner', 'snack')),

  -- Meal info
  meal_name TEXT NOT NULL,
  meal_description TEXT,
  prep_time TEXT, -- "15 minutes"

  -- Nutrition
  calories DECIMAL NOT NULL,
  protein_g DECIMAL NOT NULL,
  carbs_g DECIMAL NOT NULL,
  fat_g DECIMAL NOT NULL,

  -- Recipe details
  ingredients TEXT[] DEFAULT '{}',
  instructions TEXT[] DEFAULT '{}',

  -- Tracking
  is_swapped BOOLEAN NOT NULL DEFAULT false,
  is_completed BOOLEAN NOT NULL DEFAULT false,

  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_meal_plan_items_plan ON public.meal_plan_items(meal_plan_id);
CREATE INDEX idx_meal_plan_items_date ON public.meal_plan_items(meal_plan_id, plan_date, meal_type);

-- =============================================
-- RECENT SEARCHES (for autocomplete)
-- =============================================
CREATE TABLE public.food_search_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,

  search_query TEXT NOT NULL,
  selected_food_id UUID REFERENCES public.foods(id) ON DELETE CASCADE,
  selected_custom_food_id UUID REFERENCES public.custom_foods(id) ON DELETE CASCADE,

  search_count INTEGER NOT NULL DEFAULT 1,
  last_searched_at TIMESTAMPTZ NOT NULL DEFAULT now(),

  UNIQUE(user_id, search_query)
);

CREATE INDEX idx_food_search_history_user ON public.food_search_history(user_id, last_searched_at DESC);

-- =============================================
-- HELPER FUNCTIONS
-- =============================================

-- Function to get or create daily nutrition summary
CREATE OR REPLACE FUNCTION get_or_create_daily_nutrition(
  p_user_id UUID,
  p_date DATE,
  p_target_calories INTEGER,
  p_target_protein INTEGER,
  p_target_carbs INTEGER,
  p_target_fat INTEGER
) RETURNS UUID AS $$
DECLARE
  v_id UUID;
BEGIN
  SELECT id INTO v_id FROM daily_nutrition
  WHERE user_id = p_user_id AND summary_date = p_date;

  IF v_id IS NULL THEN
    INSERT INTO daily_nutrition (
      user_id, summary_date,
      target_calories, target_protein_g, target_carbs_g, target_fat_g
    )
    VALUES (
      p_user_id, p_date,
      p_target_calories, p_target_protein, p_target_carbs, p_target_fat
    )
    RETURNING id INTO v_id;
  END IF;

  RETURN v_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to recalculate daily nutrition totals from food logs
CREATE OR REPLACE FUNCTION recalculate_daily_nutrition(
  p_user_id UUID,
  p_date DATE
) RETURNS void AS $$
DECLARE
  v_totals RECORD;
BEGIN
  -- Sum up all food logs for the day
  SELECT
    COALESCE(SUM(calories), 0) as total_calories,
    COALESCE(SUM(protein_g), 0) as total_protein,
    COALESCE(SUM(carbs_g), 0) as total_carbs,
    COALESCE(SUM(fat_g), 0) as total_fat,
    COALESCE(SUM(fiber_g), 0) as total_fiber
  INTO v_totals
  FROM food_logs
  WHERE user_id = p_user_id AND log_date = p_date;

  -- Update daily nutrition
  UPDATE daily_nutrition SET
    total_calories = v_totals.total_calories,
    total_protein_g = v_totals.total_protein,
    total_carbs_g = v_totals.total_carbs,
    total_fat_g = v_totals.total_fat,
    total_fiber_g = v_totals.total_fiber,
    protein_target_hit = (v_totals.total_protein >= target_protein_g),
    calories_within_range = (
      v_totals.total_calories >= target_calories * 0.9 AND
      v_totals.total_calories <= target_calories * 1.1
    ),
    updated_at = now()
  WHERE user_id = p_user_id AND summary_date = p_date;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to recalculate daily nutrition when food logs change
CREATE OR REPLACE FUNCTION trigger_recalculate_nutrition()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    PERFORM recalculate_daily_nutrition(OLD.user_id, OLD.log_date);
    RETURN OLD;
  ELSE
    PERFORM recalculate_daily_nutrition(NEW.user_id, NEW.log_date);
    RETURN NEW;
  END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER food_log_nutrition_update
AFTER INSERT OR UPDATE OR DELETE ON public.food_logs
FOR EACH ROW EXECUTE FUNCTION trigger_recalculate_nutrition();

-- =============================================
-- ROW LEVEL SECURITY
-- =============================================

ALTER TABLE public.dietary_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.foods ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.custom_foods ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.food_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.daily_nutrition ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.favorite_foods ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.meal_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.meal_plan_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.food_search_history ENABLE ROW LEVEL SECURITY;

-- Foods are readable by all authenticated users (they're shared)
CREATE POLICY "Foods are viewable by authenticated users"
  ON public.foods FOR SELECT
  TO authenticated
  USING (true);

-- Only service role can insert/update foods (from API sync)
CREATE POLICY "Service role can manage foods"
  ON public.foods FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- Dietary preferences - users can only access their own
CREATE POLICY "Users can view their own dietary preferences"
  ON public.dietary_preferences FOR SELECT
  TO authenticated
  USING (user_id IN (SELECT id FROM users WHERE clerk_id = auth.jwt() ->> 'sub'));

CREATE POLICY "Users can insert their own dietary preferences"
  ON public.dietary_preferences FOR INSERT
  TO authenticated
  WITH CHECK (user_id IN (SELECT id FROM users WHERE clerk_id = auth.jwt() ->> 'sub'));

CREATE POLICY "Users can update their own dietary preferences"
  ON public.dietary_preferences FOR UPDATE
  TO authenticated
  USING (user_id IN (SELECT id FROM users WHERE clerk_id = auth.jwt() ->> 'sub'));

-- Custom foods - users can access their own or public ones
CREATE POLICY "Users can view their own or public custom foods"
  ON public.custom_foods FOR SELECT
  TO authenticated
  USING (
    user_id IN (SELECT id FROM users WHERE clerk_id = auth.jwt() ->> 'sub')
    OR is_public = true
  );

CREATE POLICY "Users can insert their own custom foods"
  ON public.custom_foods FOR INSERT
  TO authenticated
  WITH CHECK (user_id IN (SELECT id FROM users WHERE clerk_id = auth.jwt() ->> 'sub'));

CREATE POLICY "Users can update their own custom foods"
  ON public.custom_foods FOR UPDATE
  TO authenticated
  USING (user_id IN (SELECT id FROM users WHERE clerk_id = auth.jwt() ->> 'sub'));

CREATE POLICY "Users can delete their own custom foods"
  ON public.custom_foods FOR DELETE
  TO authenticated
  USING (user_id IN (SELECT id FROM users WHERE clerk_id = auth.jwt() ->> 'sub'));

-- Food logs - users can only access their own
CREATE POLICY "Users can view their own food logs"
  ON public.food_logs FOR SELECT
  TO authenticated
  USING (user_id IN (SELECT id FROM users WHERE clerk_id = auth.jwt() ->> 'sub'));

CREATE POLICY "Users can insert their own food logs"
  ON public.food_logs FOR INSERT
  TO authenticated
  WITH CHECK (user_id IN (SELECT id FROM users WHERE clerk_id = auth.jwt() ->> 'sub'));

CREATE POLICY "Users can update their own food logs"
  ON public.food_logs FOR UPDATE
  TO authenticated
  USING (user_id IN (SELECT id FROM users WHERE clerk_id = auth.jwt() ->> 'sub'));

CREATE POLICY "Users can delete their own food logs"
  ON public.food_logs FOR DELETE
  TO authenticated
  USING (user_id IN (SELECT id FROM users WHERE clerk_id = auth.jwt() ->> 'sub'));

-- Daily nutrition - users can only access their own
CREATE POLICY "Users can view their own daily nutrition"
  ON public.daily_nutrition FOR SELECT
  TO authenticated
  USING (user_id IN (SELECT id FROM users WHERE clerk_id = auth.jwt() ->> 'sub'));

CREATE POLICY "Users can insert their own daily nutrition"
  ON public.daily_nutrition FOR INSERT
  TO authenticated
  WITH CHECK (user_id IN (SELECT id FROM users WHERE clerk_id = auth.jwt() ->> 'sub'));

CREATE POLICY "Users can update their own daily nutrition"
  ON public.daily_nutrition FOR UPDATE
  TO authenticated
  USING (user_id IN (SELECT id FROM users WHERE clerk_id = auth.jwt() ->> 'sub'));

-- Favorite foods - users can only access their own
CREATE POLICY "Users can view their own favorite foods"
  ON public.favorite_foods FOR SELECT
  TO authenticated
  USING (user_id IN (SELECT id FROM users WHERE clerk_id = auth.jwt() ->> 'sub'));

CREATE POLICY "Users can insert their own favorite foods"
  ON public.favorite_foods FOR INSERT
  TO authenticated
  WITH CHECK (user_id IN (SELECT id FROM users WHERE clerk_id = auth.jwt() ->> 'sub'));

CREATE POLICY "Users can delete their own favorite foods"
  ON public.favorite_foods FOR DELETE
  TO authenticated
  USING (user_id IN (SELECT id FROM users WHERE clerk_id = auth.jwt() ->> 'sub'));

-- Meal plans - users can only access their own
CREATE POLICY "Users can view their own meal plans"
  ON public.meal_plans FOR SELECT
  TO authenticated
  USING (user_id IN (SELECT id FROM users WHERE clerk_id = auth.jwt() ->> 'sub'));

CREATE POLICY "Users can insert their own meal plans"
  ON public.meal_plans FOR INSERT
  TO authenticated
  WITH CHECK (user_id IN (SELECT id FROM users WHERE clerk_id = auth.jwt() ->> 'sub'));

CREATE POLICY "Users can update their own meal plans"
  ON public.meal_plans FOR UPDATE
  TO authenticated
  USING (user_id IN (SELECT id FROM users WHERE clerk_id = auth.jwt() ->> 'sub'));

CREATE POLICY "Users can delete their own meal plans"
  ON public.meal_plans FOR DELETE
  TO authenticated
  USING (user_id IN (SELECT id FROM users WHERE clerk_id = auth.jwt() ->> 'sub'));

-- Meal plan items - access through meal plan
CREATE POLICY "Users can view their own meal plan items"
  ON public.meal_plan_items FOR SELECT
  TO authenticated
  USING (meal_plan_id IN (
    SELECT id FROM meal_plans
    WHERE user_id IN (SELECT id FROM users WHERE clerk_id = auth.jwt() ->> 'sub')
  ));

CREATE POLICY "Users can insert their own meal plan items"
  ON public.meal_plan_items FOR INSERT
  TO authenticated
  WITH CHECK (meal_plan_id IN (
    SELECT id FROM meal_plans
    WHERE user_id IN (SELECT id FROM users WHERE clerk_id = auth.jwt() ->> 'sub')
  ));

CREATE POLICY "Users can update their own meal plan items"
  ON public.meal_plan_items FOR UPDATE
  TO authenticated
  USING (meal_plan_id IN (
    SELECT id FROM meal_plans
    WHERE user_id IN (SELECT id FROM users WHERE clerk_id = auth.jwt() ->> 'sub')
  ));

CREATE POLICY "Users can delete their own meal plan items"
  ON public.meal_plan_items FOR DELETE
  TO authenticated
  USING (meal_plan_id IN (
    SELECT id FROM meal_plans
    WHERE user_id IN (SELECT id FROM users WHERE clerk_id = auth.jwt() ->> 'sub')
  ));

-- Search history - users can only access their own
CREATE POLICY "Users can view their own search history"
  ON public.food_search_history FOR SELECT
  TO authenticated
  USING (user_id IN (SELECT id FROM users WHERE clerk_id = auth.jwt() ->> 'sub'));

CREATE POLICY "Users can insert their own search history"
  ON public.food_search_history FOR INSERT
  TO authenticated
  WITH CHECK (user_id IN (SELECT id FROM users WHERE clerk_id = auth.jwt() ->> 'sub'));

CREATE POLICY "Users can update their own search history"
  ON public.food_search_history FOR UPDATE
  TO authenticated
  USING (user_id IN (SELECT id FROM users WHERE clerk_id = auth.jwt() ->> 'sub'));

CREATE POLICY "Users can delete their own search history"
  ON public.food_search_history FOR DELETE
  TO authenticated
  USING (user_id IN (SELECT id FROM users WHERE clerk_id = auth.jwt() ->> 'sub'));
