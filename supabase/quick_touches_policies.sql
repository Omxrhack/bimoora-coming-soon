-- =========================================
-- Quick Touches - Add read_at column if not exists
-- =========================================
ALTER TABLE public.quick_touches 
ADD COLUMN IF NOT EXISTS read_at TIMESTAMPTZ;

-- =========================================
-- Update touch_type enum to include 'custom'
-- =========================================
-- First check if type exists and add 'custom' value if needed
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_enum 
        WHERE enumlabel = 'custom' 
        AND enumtypid = (SELECT oid FROM pg_type WHERE typname = 'touch_type')
    ) THEN
        ALTER TYPE public.touch_type ADD VALUE IF NOT EXISTS 'custom';
    END IF;
EXCEPTION
    WHEN others THEN
        -- Type might not exist yet or already has the value
        NULL;
END$$;

-- =========================================
-- RLS Policies for Quick Touches Table
-- =========================================

-- Drop existing policies if any
DROP POLICY IF EXISTS "quick_touches_select_own" ON public.quick_touches;
DROP POLICY IF EXISTS "quick_touches_insert_own" ON public.quick_touches;
DROP POLICY IF EXISTS "quick_touches_update_own" ON public.quick_touches;
DROP POLICY IF EXISTS "quick_touches_delete_own" ON public.quick_touches;

-- Enable RLS
ALTER TABLE public.quick_touches ENABLE ROW LEVEL SECURITY;

-- Users can read touches from their couple spaces
CREATE POLICY "quick_touches_select_own" ON public.quick_touches
FOR SELECT
USING (
    EXISTS (
        SELECT 1 FROM public.couple_members cm
        WHERE cm.couple_id = quick_touches.couple_id
        AND cm.user_id = auth.uid()
        AND cm.left_at IS NULL
    )
);

-- Users can create touches in their couple spaces (and must be the sender)
CREATE POLICY "quick_touches_insert_own" ON public.quick_touches
FOR INSERT
WITH CHECK (
    sender_id = auth.uid()
    AND EXISTS (
        SELECT 1 FROM public.couple_members cm
        WHERE cm.couple_id = quick_touches.couple_id
        AND cm.user_id = auth.uid()
        AND cm.left_at IS NULL
    )
);

-- Users can update touches (only to mark as read - receivers only)
CREATE POLICY "quick_touches_update_own" ON public.quick_touches
FOR UPDATE
USING (
    -- Must be a member of the couple
    EXISTS (
        SELECT 1 FROM public.couple_members cm
        WHERE cm.couple_id = quick_touches.couple_id
        AND cm.user_id = auth.uid()
        AND cm.left_at IS NULL
    )
    -- And NOT the sender (only receiver can mark as read)
    AND sender_id != auth.uid()
);

-- Users can delete their own sent touches
CREATE POLICY "quick_touches_delete_own" ON public.quick_touches
FOR DELETE
USING (
    sender_id = auth.uid()
);

-- =========================================
-- Index for faster queries
-- =========================================
CREATE INDEX IF NOT EXISTS idx_quick_touches_couple_created 
ON public.quick_touches(couple_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_quick_touches_unread 
ON public.quick_touches(couple_id, sender_id, read_at) 
WHERE read_at IS NULL;

-- =========================================
-- Function to send a quick touch securely
-- =========================================
CREATE OR REPLACE FUNCTION public.send_quick_touch(
    p_couple_id UUID,
    p_touch_type public.touch_type,
    p_payload TEXT
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_touch_id UUID;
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

    INSERT INTO quick_touches (
        couple_id,
        sender_id,
        touch_type,
        payload
    ) VALUES (
        p_couple_id,
        auth.uid(),
        p_touch_type,
        p_payload
    )
    RETURNING id INTO v_touch_id;

    RETURN v_touch_id;
END;
$$;

-- =========================================
-- Function to get recent touches with sender info
-- =========================================
CREATE OR REPLACE FUNCTION public.get_recent_touches_secure(
    p_couple_id UUID,
    p_limit INT DEFAULT 20
)
RETURNS TABLE (
    id UUID,
    couple_id UUID,
    sender_id UUID,
    touch_type public.touch_type,
    payload TEXT,
    read_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ,
    sender_display_name TEXT,
    sender_avatar_url TEXT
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
        qt.id,
        qt.couple_id,
        qt.sender_id,
        qt.touch_type,
        qt.payload,
        qt.read_at,
        qt.created_at,
        p.display_name AS sender_display_name,
        p.avatar_url AS sender_avatar_url
    FROM quick_touches qt
    LEFT JOIN profiles p ON p.id = qt.sender_id
    WHERE qt.couple_id = p_couple_id
    ORDER BY qt.created_at DESC
    LIMIT p_limit;
END;
$$;

-- =========================================
-- Function to get unread touch count
-- =========================================
CREATE OR REPLACE FUNCTION public.get_unread_touch_count(p_couple_id UUID)
RETURNS INT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_count INT;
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

    SELECT COUNT(*)::INT INTO v_count
    FROM quick_touches qt
    WHERE qt.couple_id = p_couple_id
    AND qt.sender_id != auth.uid()
    AND qt.read_at IS NULL;

    RETURN v_count;
END;
$$;

-- =========================================
-- Function to mark touches as read
-- =========================================
CREATE OR REPLACE FUNCTION public.mark_touches_as_read(p_couple_id UUID)
RETURNS INT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_updated INT;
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

    UPDATE quick_touches
    SET read_at = NOW()
    WHERE couple_id = p_couple_id
    AND sender_id != auth.uid()
    AND read_at IS NULL;

    GET DIAGNOSTICS v_updated = ROW_COUNT;
    RETURN v_updated;
END;
$$;
