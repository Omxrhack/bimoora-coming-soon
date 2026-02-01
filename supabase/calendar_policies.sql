-- =============================================
-- CALENDAR & SPECIAL DAYS - RLS & Functions
-- Phase 4: Calendario con aniversarios y días especiales
-- =============================================

-- =============================================
-- 1. Create special_days table
-- =============================================

CREATE TABLE IF NOT EXISTS special_days (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    couple_id UUID NOT NULL REFERENCES couple_spaces(id) ON DELETE CASCADE,
    marked_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    day_date DATE NOT NULL,
    marker_type VARCHAR(20) NOT NULL DEFAULT 'fire', -- 'fire', 'star', 'heart'
    note TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    
    -- Prevent duplicate markers for same day by same user
    UNIQUE(couple_id, day_date, marked_by)
);

-- Index for fast calendar queries
CREATE INDEX IF NOT EXISTS idx_special_days_couple_date 
ON special_days(couple_id, day_date);

-- =============================================
-- 2. Enable RLS on special_days
-- =============================================

ALTER TABLE special_days ENABLE ROW LEVEL SECURITY;

-- =============================================
-- 3. RPC Functions (avoid RLS recursion)
-- =============================================

-- Function to get calendar data for a month
CREATE OR REPLACE FUNCTION get_calendar_data(
    p_couple_id UUID,
    p_year INT,
    p_month INT
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_user_id UUID;
    v_is_member BOOLEAN;
    v_start_date DATE;
    v_end_date DATE;
    v_events JSON;
    v_special_days JSON;
    v_relationship_started DATE;
BEGIN
    -- Get current user
    v_user_id := auth.uid();
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Not authenticated';
    END IF;

    -- Verify membership
    SELECT EXISTS(
        SELECT 1 FROM couple_members 
        WHERE couple_id = p_couple_id AND user_id = v_user_id AND left_at IS NULL
    ) INTO v_is_member;

    IF NOT v_is_member THEN
        RAISE EXCEPTION 'Not a member of this space';
    END IF;

    -- Calculate date range for the month
    v_start_date := make_date(p_year, p_month, 1);
    v_end_date := (v_start_date + INTERVAL '1 month' - INTERVAL '1 day')::DATE;

    -- Get relationship start date
    SELECT relationship_started_on INTO v_relationship_started
    FROM couple_spaces WHERE id = p_couple_id;

    -- Get events for the month
    SELECT COALESCE(json_agg(json_build_object(
        'id', e.id,
        'title', e.title,
        'description', e.description,
        'starts_at', e.starts_at,
        'ends_at', e.ends_at,
        'all_day', e.all_day
    )), '[]'::json)
    INTO v_events
    FROM events e
    WHERE e.couple_id = p_couple_id
      AND e.starts_at::DATE >= v_start_date
      AND e.starts_at::DATE <= v_end_date;

    -- Get special days for the month
    SELECT COALESCE(json_agg(json_build_object(
        'id', sd.id,
        'day_date', sd.day_date,
        'marker_type', sd.marker_type,
        'note', sd.note,
        'marked_by', sd.marked_by,
        'is_mine', sd.marked_by = v_user_id
    )), '[]'::json)
    INTO v_special_days
    FROM special_days sd
    WHERE sd.couple_id = p_couple_id
      AND sd.day_date >= v_start_date
      AND sd.day_date <= v_end_date;

    -- Return combined data
    RETURN json_build_object(
        'year', p_year,
        'month', p_month,
        'relationship_started_on', v_relationship_started,
        'events', v_events,
        'special_days', v_special_days
    );
END;
$$;

-- Function to mark a special day
CREATE OR REPLACE FUNCTION mark_special_day(
    p_couple_id UUID,
    p_day_date DATE,
    p_marker_type VARCHAR DEFAULT 'fire',
    p_note TEXT DEFAULT NULL
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_user_id UUID;
    v_is_member BOOLEAN;
    v_special_day_id UUID;
BEGIN
    -- Get current user
    v_user_id := auth.uid();
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Not authenticated';
    END IF;

    -- Verify membership
    SELECT EXISTS(
        SELECT 1 FROM couple_members 
        WHERE couple_id = p_couple_id AND user_id = v_user_id AND left_at IS NULL
    ) INTO v_is_member;

    IF NOT v_is_member THEN
        RAISE EXCEPTION 'Not a member of this space';
    END IF;

    -- Insert or update the special day
    INSERT INTO special_days (couple_id, marked_by, day_date, marker_type, note)
    VALUES (p_couple_id, v_user_id, p_day_date, p_marker_type, p_note)
    ON CONFLICT (couple_id, day_date, marked_by) 
    DO UPDATE SET marker_type = EXCLUDED.marker_type, note = EXCLUDED.note
    RETURNING id INTO v_special_day_id;

    RETURN json_build_object(
        'success', true,
        'id', v_special_day_id
    );
END;
$$;

-- Function to unmark a special day
CREATE OR REPLACE FUNCTION unmark_special_day(
    p_couple_id UUID,
    p_day_date DATE
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_user_id UUID;
    v_is_member BOOLEAN;
BEGIN
    -- Get current user
    v_user_id := auth.uid();
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Not authenticated';
    END IF;

    -- Verify membership
    SELECT EXISTS(
        SELECT 1 FROM couple_members 
        WHERE couple_id = p_couple_id AND user_id = v_user_id AND left_at IS NULL
    ) INTO v_is_member;

    IF NOT v_is_member THEN
        RAISE EXCEPTION 'Not a member of this space';
    END IF;

    -- Delete only the user's own marker
    DELETE FROM special_days 
    WHERE couple_id = p_couple_id 
      AND day_date = p_day_date 
      AND marked_by = v_user_id;

    RETURN json_build_object('success', true);
END;
$$;

-- =============================================
-- 4. Basic RLS Policies (for direct reads if needed)
-- =============================================

-- Policy: Members can view special days in their spaces
DROP POLICY IF EXISTS "Members can view special days" ON special_days;
CREATE POLICY "Members can view special days" ON special_days
FOR SELECT USING (
    EXISTS (
        SELECT 1 FROM couple_members cm
        WHERE cm.couple_id = special_days.couple_id
          AND cm.user_id = auth.uid()
          AND cm.left_at IS NULL
    )
);

-- Policy: Members can insert their own special days
DROP POLICY IF EXISTS "Members can insert special days" ON special_days;
CREATE POLICY "Members can insert special days" ON special_days
FOR INSERT WITH CHECK (
    marked_by = auth.uid() AND
    EXISTS (
        SELECT 1 FROM couple_members cm
        WHERE cm.couple_id = special_days.couple_id
          AND cm.user_id = auth.uid()
          AND cm.left_at IS NULL
    )
);

-- Policy: Users can delete only their own special days
DROP POLICY IF EXISTS "Users can delete own special days" ON special_days;
CREATE POLICY "Users can delete own special days" ON special_days
FOR DELETE USING (marked_by = auth.uid());

-- =============================================
-- Grant execute permissions
-- =============================================
GRANT EXECUTE ON FUNCTION get_calendar_data TO authenticated;
GRANT EXECUTE ON FUNCTION mark_special_day TO authenticated;
GRANT EXECUTE ON FUNCTION unmark_special_day TO authenticated;
