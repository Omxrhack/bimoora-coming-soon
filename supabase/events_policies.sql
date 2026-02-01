-- =========================================
-- RLS Policies for Events Table
-- =========================================

-- Drop existing policies if any
DROP POLICY IF EXISTS "events_select_own" ON public.events;
DROP POLICY IF EXISTS "events_insert_own" ON public.events;
DROP POLICY IF EXISTS "events_update_own" ON public.events;
DROP POLICY IF EXISTS "events_delete_own" ON public.events;

-- Users can read events from their couple spaces
CREATE POLICY "events_select_own" ON public.events
FOR SELECT
USING (
    EXISTS (
        SELECT 1 FROM public.couple_members cm
        WHERE cm.couple_id = events.couple_id
        AND cm.user_id = auth.uid()
        AND cm.left_at IS NULL
    )
);

-- Users can create events in their couple spaces
CREATE POLICY "events_insert_own" ON public.events
FOR INSERT
WITH CHECK (
    EXISTS (
        SELECT 1 FROM public.couple_members cm
        WHERE cm.couple_id = events.couple_id
        AND cm.user_id = auth.uid()
        AND cm.left_at IS NULL
    )
    AND creator_id = auth.uid()
);

-- Users can update events they created or events in their space
CREATE POLICY "events_update_own" ON public.events
FOR UPDATE
USING (
    EXISTS (
        SELECT 1 FROM public.couple_members cm
        WHERE cm.couple_id = events.couple_id
        AND cm.user_id = auth.uid()
        AND cm.left_at IS NULL
    )
);

-- Users can delete events they created
CREATE POLICY "events_delete_own" ON public.events
FOR DELETE
USING (
    creator_id = auth.uid()
    OR EXISTS (
        SELECT 1 FROM public.couple_members cm
        WHERE cm.couple_id = events.couple_id
        AND cm.user_id = auth.uid()
        AND cm.left_at IS NULL
        AND cm.role = 'owner'
    )
);

-- =========================================
-- Function to get events securely (avoids RLS recursion)
-- =========================================
CREATE OR REPLACE FUNCTION public.get_couple_events_secure(p_couple_id UUID)
RETURNS TABLE (
    id UUID,
    couple_id UUID,
    creator_id UUID,
    title TEXT,
    description TEXT,
    starts_at TIMESTAMPTZ,
    ends_at TIMESTAMPTZ,
    all_day BOOLEAN,
    recurrence_rule TEXT,
    created_at TIMESTAMPTZ,
    updated_at TIMESTAMPTZ
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    -- Verify user is a member of this couple
    IF NOT EXISTS (
        SELECT 1 FROM couple_members cm
        WHERE cm.couple_id = p_couple_id
        AND cm.user_id = auth.uid()
        AND cm.left_at IS NULL
    ) THEN
        RAISE EXCEPTION 'Not a member of this couple space';
    END IF;

    RETURN QUERY
    SELECT 
        e.id,
        e.couple_id,
        e.creator_id,
        e.title,
        e.description,
        e.starts_at,
        e.ends_at,
        e.all_day,
        e.recurrence_rule,
        e.created_at,
        e.updated_at
    FROM events e
    WHERE e.couple_id = p_couple_id
    ORDER BY e.starts_at ASC;
END;
$$;

-- =========================================
-- Function to get upcoming events
-- =========================================
CREATE OR REPLACE FUNCTION public.get_upcoming_events_secure(p_couple_id UUID, p_limit INT DEFAULT 5)
RETURNS TABLE (
    id UUID,
    couple_id UUID,
    creator_id UUID,
    title TEXT,
    description TEXT,
    starts_at TIMESTAMPTZ,
    ends_at TIMESTAMPTZ,
    all_day BOOLEAN,
    recurrence_rule TEXT,
    created_at TIMESTAMPTZ,
    updated_at TIMESTAMPTZ
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    -- Verify user is a member of this couple
    IF NOT EXISTS (
        SELECT 1 FROM couple_members cm
        WHERE cm.couple_id = p_couple_id
        AND cm.user_id = auth.uid()
        AND cm.left_at IS NULL
    ) THEN
        RAISE EXCEPTION 'Not a member of this couple space';
    END IF;

    RETURN QUERY
    SELECT 
        e.id,
        e.couple_id,
        e.creator_id,
        e.title,
        e.description,
        e.starts_at,
        e.ends_at,
        e.all_day,
        e.recurrence_rule,
        e.created_at,
        e.updated_at
    FROM events e
    WHERE e.couple_id = p_couple_id
    AND e.starts_at >= NOW()
    ORDER BY e.starts_at ASC
    LIMIT p_limit;
END;
$$;

-- =========================================
-- Function to create an event securely
-- =========================================
CREATE OR REPLACE FUNCTION public.create_event_secure(
    p_couple_id UUID,
    p_title TEXT,
    p_description TEXT DEFAULT NULL,
    p_starts_at TIMESTAMPTZ DEFAULT NULL,
    p_ends_at TIMESTAMPTZ DEFAULT NULL,
    p_all_day BOOLEAN DEFAULT TRUE,
    p_recurrence_rule TEXT DEFAULT NULL
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_event_id UUID;
BEGIN
    -- Verify user is a member of this couple
    IF NOT EXISTS (
        SELECT 1 FROM couple_members cm
        WHERE cm.couple_id = p_couple_id
        AND cm.user_id = auth.uid()
        AND cm.left_at IS NULL
    ) THEN
        RAISE EXCEPTION 'Not a member of this couple space';
    END IF;

    INSERT INTO events (
        couple_id,
        creator_id,
        title,
        description,
        starts_at,
        ends_at,
        all_day,
        recurrence_rule
    ) VALUES (
        p_couple_id,
        auth.uid(),
        p_title,
        p_description,
        COALESCE(p_starts_at, NOW()),
        p_ends_at,
        p_all_day,
        p_recurrence_rule
    )
    RETURNING id INTO v_event_id;

    RETURN v_event_id;
END;
$$;
