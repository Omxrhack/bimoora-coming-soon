-- ===========================================
-- FIX EVENTS RLS - Policy Violation Issue
-- ===========================================
-- Este script corrige el error "new row violates row-level security policy"
-- en la tabla events usando SECURITY DEFINER functions
-- ===========================================

-- ============================================
-- PASO 1: ELIMINAR POLÍTICAS VIEJAS
-- ============================================

DROP POLICY IF EXISTS "events_select_own" ON public.events;
DROP POLICY IF EXISTS "events_insert_own" ON public.events;
DROP POLICY IF EXISTS "events_update_own" ON public.events;
DROP POLICY IF EXISTS "events_delete_own" ON public.events;
DROP POLICY IF EXISTS "events_select_policy" ON public.events;
DROP POLICY IF EXISTS "events_insert_policy" ON public.events;
DROP POLICY IF EXISTS "events_update_policy" ON public.events;
DROP POLICY IF EXISTS "events_delete_policy" ON public.events;

-- ============================================
-- PASO 2: ELIMINAR FUNCIONES EXISTENTES
-- ============================================

DROP FUNCTION IF EXISTS is_events_couple_member(UUID, UUID);
DROP FUNCTION IF EXISTS get_couple_events_secure(UUID);
DROP FUNCTION IF EXISTS get_upcoming_events_secure(UUID, INT);
-- Drop both versions of create_event_secure (old returns UUID, new returns JSONB)
DROP FUNCTION IF EXISTS create_event_secure(UUID, TEXT, TEXT, TIMESTAMPTZ, TIMESTAMPTZ, BOOLEAN, TEXT);
DROP FUNCTION IF EXISTS update_event_secure(UUID, UUID, TEXT, TEXT, TIMESTAMPTZ, TIMESTAMPTZ, BOOLEAN, TEXT);
DROP FUNCTION IF EXISTS delete_event_secure(UUID, UUID);

-- Force drop any existing create_event_secure regardless of signature
DO $$
BEGIN
    DROP FUNCTION IF EXISTS create_event_secure;
EXCEPTION WHEN OTHERS THEN
    NULL;
END $$;

-- ============================================
-- PASO 3: CREAR FUNCIONES SECURITY DEFINER
-- ============================================

-- Función helper para verificar membresía (evita recursión RLS)
CREATE OR REPLACE FUNCTION is_events_couple_member(p_couple_id UUID, p_user_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM couple_members
        WHERE couple_id = p_couple_id
        AND user_id = p_user_id
        AND left_at IS NULL
    );
END;
$$;

-- Función para obtener eventos de un couple
CREATE OR REPLACE FUNCTION get_couple_events_secure(p_couple_id UUID)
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
    IF NOT is_events_couple_member(p_couple_id, auth.uid()) THEN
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

-- Función para obtener próximos eventos
CREATE OR REPLACE FUNCTION get_upcoming_events_secure(p_couple_id UUID, p_limit INT DEFAULT 5)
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
    IF NOT is_events_couple_member(p_couple_id, auth.uid()) THEN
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

-- Función para crear evento (con datos para notificación)
CREATE OR REPLACE FUNCTION create_event_secure(
    p_couple_id UUID,
    p_title TEXT,
    p_description TEXT DEFAULT NULL,
    p_starts_at TIMESTAMPTZ DEFAULT NULL,
    p_ends_at TIMESTAMPTZ DEFAULT NULL,
    p_all_day BOOLEAN DEFAULT TRUE,
    p_recurrence_rule TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_event_id UUID;
    v_user_id UUID;
    v_partner_id UUID;
    v_partner_email TEXT;
    v_partner_name TEXT;
    v_creator_name TEXT;
    v_space_title TEXT;
BEGIN
    v_user_id := auth.uid();
    
    -- Verify user is a member of this couple
    IF NOT is_events_couple_member(p_couple_id, v_user_id) THEN
        RAISE EXCEPTION 'Not a member of this couple space';
    END IF;

    -- Insert the event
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
        v_user_id,
        p_title,
        p_description,
        COALESCE(p_starts_at, NOW()),
        p_ends_at,
        p_all_day,
        p_recurrence_rule
    )
    RETURNING id INTO v_event_id;

    -- Get creator name
    SELECT username INTO v_creator_name
    FROM profiles
    WHERE id = v_user_id;

    -- Get partner info
    SELECT cm.user_id INTO v_partner_id
    FROM couple_members cm
    WHERE cm.couple_id = p_couple_id
    AND cm.user_id != v_user_id
    AND cm.left_at IS NULL
    LIMIT 1;

    IF v_partner_id IS NOT NULL THEN
        -- Get partner email from auth.users
        SELECT email INTO v_partner_email
        FROM auth.users
        WHERE id = v_partner_id;

        -- Get partner name
        SELECT username INTO v_partner_name
        FROM profiles
        WHERE id = v_partner_id;
    END IF;

    -- Get space title
    SELECT title INTO v_space_title
    FROM couple_spaces
    WHERE id = p_couple_id;

    -- Return all data needed for notification
    RETURN jsonb_build_object(
        'event_id', v_event_id,
        'event_title', p_title,
        'event_date', COALESCE(p_starts_at, NOW()),
        'event_description', p_description,
        'partner_email', v_partner_email,
        'partner_name', COALESCE(v_partner_name, 'tu pareja'),
        'creator_name', COALESCE(v_creator_name, 'Tu pareja'),
        'space_title', COALESCE(v_space_title, 'vuestro espacio')
    );
END;
$$;

-- Función para actualizar evento
CREATE OR REPLACE FUNCTION update_event_secure(
    p_event_id UUID,
    p_couple_id UUID,
    p_title TEXT DEFAULT NULL,
    p_description TEXT DEFAULT NULL,
    p_starts_at TIMESTAMPTZ DEFAULT NULL,
    p_ends_at TIMESTAMPTZ DEFAULT NULL,
    p_all_day BOOLEAN DEFAULT NULL,
    p_recurrence_rule TEXT DEFAULT NULL
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_user_id UUID;
BEGIN
    v_user_id := auth.uid();
    
    -- Verify user is a member of this couple
    IF NOT is_events_couple_member(p_couple_id, v_user_id) THEN
        RAISE EXCEPTION 'Not a member of this couple space';
    END IF;

    -- Update only non-null fields
    UPDATE events
    SET 
        title = COALESCE(p_title, title),
        description = COALESCE(p_description, description),
        starts_at = COALESCE(p_starts_at, starts_at),
        ends_at = COALESCE(p_ends_at, ends_at),
        all_day = COALESCE(p_all_day, all_day),
        recurrence_rule = COALESCE(p_recurrence_rule, recurrence_rule),
        updated_at = NOW()
    WHERE id = p_event_id
    AND couple_id = p_couple_id;

    RETURN FOUND;
END;
$$;

-- Función para eliminar evento
CREATE OR REPLACE FUNCTION delete_event_secure(
    p_event_id UUID,
    p_couple_id UUID
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_user_id UUID;
BEGIN
    v_user_id := auth.uid();
    
    -- Verify user is a member of this couple
    IF NOT is_events_couple_member(p_couple_id, v_user_id) THEN
        RAISE EXCEPTION 'Not a member of this couple space';
    END IF;

    DELETE FROM events
    WHERE id = p_event_id
    AND couple_id = p_couple_id;

    RETURN FOUND;
END;
$$;

-- ============================================
-- PASO 4: CREAR POLÍTICAS RLS SIMPLIFICADAS
-- ============================================

-- Política SELECT: Usar función helper para evitar recursión
CREATE POLICY "events_select_policy" ON public.events
    FOR SELECT
    USING (is_events_couple_member(couple_id, auth.uid()));

-- Política INSERT: Solo miembros pueden insertar
CREATE POLICY "events_insert_policy" ON public.events
    FOR INSERT
    WITH CHECK (
        creator_id = auth.uid() 
        AND is_events_couple_member(couple_id, auth.uid())
    );

-- Política UPDATE: Solo miembros pueden actualizar
CREATE POLICY "events_update_policy" ON public.events
    FOR UPDATE
    USING (is_events_couple_member(couple_id, auth.uid()))
    WITH CHECK (is_events_couple_member(couple_id, auth.uid()));

-- Política DELETE: Solo miembros pueden eliminar
CREATE POLICY "events_delete_policy" ON public.events
    FOR DELETE
    USING (is_events_couple_member(couple_id, auth.uid()));

-- ============================================
-- PASO 5: GRANTS
-- ============================================

GRANT EXECUTE ON FUNCTION is_events_couple_member(UUID, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION get_couple_events_secure(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION get_upcoming_events_secure(UUID, INT) TO authenticated;
GRANT EXECUTE ON FUNCTION create_event_secure(UUID, TEXT, TEXT, TIMESTAMPTZ, TIMESTAMPTZ, BOOLEAN, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION update_event_secure(UUID, UUID, TEXT, TEXT, TIMESTAMPTZ, TIMESTAMPTZ, BOOLEAN, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION delete_event_secure(UUID, UUID) TO authenticated;

-- ============================================
-- VERIFICACIÓN
-- ============================================
-- Ejecuta esto para verificar que las políticas están correctas:
-- SELECT * FROM pg_policies WHERE tablename = 'events';
