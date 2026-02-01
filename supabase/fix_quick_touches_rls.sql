-- ===========================================
-- FIX QUICK_TOUCHES RLS - Stack Depth Issue
-- ===========================================
-- Este script corrige el error "stack depth limit exceeded" 
-- en la tabla quick_touches usando SECURITY DEFINER functions
-- ===========================================

-- ============================================
-- PASO 1: ELIMINAR POLÍTICAS VIEJAS
-- ============================================

DROP POLICY IF EXISTS "Users can view touches in their couple spaces" ON quick_touches;
DROP POLICY IF EXISTS "Users can insert touches in their couple spaces" ON quick_touches;
DROP POLICY IF EXISTS "Users can update their sent touches" ON quick_touches;
DROP POLICY IF EXISTS "Users can mark touches as read" ON quick_touches;
DROP POLICY IF EXISTS "quick_touches_select_policy" ON quick_touches;
DROP POLICY IF EXISTS "quick_touches_insert_policy" ON quick_touches;
DROP POLICY IF EXISTS "quick_touches_update_policy" ON quick_touches;

-- ============================================
-- PASO 2: ELIMINAR FUNCIONES EXISTENTES
-- ============================================

DROP FUNCTION IF EXISTS is_couple_member(UUID, UUID);
DROP FUNCTION IF EXISTS get_couple_touches(UUID, INTEGER);
DROP FUNCTION IF EXISTS get_last_received_touch(UUID);
DROP FUNCTION IF EXISTS get_unread_touch_count(UUID);
DROP FUNCTION IF EXISTS mark_touches_as_read(UUID);

-- ============================================
-- PASO 3: CREAR FUNCIONES SECURITY DEFINER
-- ============================================

-- Función para verificar membresía en couple (evita recursión RLS)
CREATE OR REPLACE FUNCTION is_couple_member(p_couple_id UUID, p_user_id UUID)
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
    );
END;
$$;

-- Función para obtener toques recientes (bypassa RLS completamente)
-- Nota: touch_type se castea a TEXT para compatibilidad
CREATE OR REPLACE FUNCTION get_couple_touches(
    p_couple_id UUID,
    p_limit INTEGER DEFAULT 20
)
RETURNS TABLE (
    id UUID,
    couple_id UUID,
    sender_id UUID,
    touch_type TEXT,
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
DECLARE
    v_user_id UUID;
BEGIN
    -- Get current user
    v_user_id := auth.uid();
    
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Not authenticated';
    END IF;
    
    -- Verify user is member of the couple
    IF NOT EXISTS (
        SELECT 1 FROM couple_members cm
        WHERE cm.couple_id = p_couple_id
        AND cm.user_id = v_user_id
    ) THEN
        RAISE EXCEPTION 'Not a member of this couple space';
    END IF;
    
    -- Return touches with sender info (cast touch_type to TEXT)
    RETURN QUERY
    SELECT 
        qt.id,
        qt.couple_id,
        qt.sender_id,
        qt.touch_type::TEXT,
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

-- Función para obtener el último toque recibido
CREATE OR REPLACE FUNCTION get_last_received_touch(p_couple_id UUID)
RETURNS TABLE (
    id UUID,
    couple_id UUID,
    sender_id UUID,
    touch_type TEXT,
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
DECLARE
    v_user_id UUID;
BEGIN
    v_user_id := auth.uid();
    
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Not authenticated';
    END IF;
    
    -- Verify membership
    IF NOT EXISTS (
        SELECT 1 FROM couple_members cm
        WHERE cm.couple_id = p_couple_id
        AND cm.user_id = v_user_id
    ) THEN
        RAISE EXCEPTION 'Not a member of this couple space';
    END IF;
    
    -- Return last touch NOT sent by current user (cast touch_type to TEXT)
    RETURN QUERY
    SELECT 
        qt.id,
        qt.couple_id,
        qt.sender_id,
        qt.touch_type::TEXT,
        qt.payload,
        qt.read_at,
        qt.created_at,
        p.display_name AS sender_display_name,
        p.avatar_url AS sender_avatar_url
    FROM quick_touches qt
    LEFT JOIN profiles p ON p.id = qt.sender_id
    WHERE qt.couple_id = p_couple_id
    AND qt.sender_id != v_user_id
    ORDER BY qt.created_at DESC
    LIMIT 1;
END;
$$;

-- Función para contar toques no leídos
CREATE OR REPLACE FUNCTION get_unread_touch_count(p_couple_id UUID)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_user_id UUID;
    v_count INTEGER;
BEGIN
    v_user_id := auth.uid();
    
    IF v_user_id IS NULL THEN
        RETURN 0;
    END IF;
    
    -- Verify membership
    IF NOT EXISTS (
        SELECT 1 FROM couple_members cm
        WHERE cm.couple_id = p_couple_id
        AND cm.user_id = v_user_id
    ) THEN
        RETURN 0;
    END IF;
    
    -- Count unread touches NOT sent by current user
    SELECT COUNT(*)::INTEGER INTO v_count
    FROM quick_touches
    WHERE couple_id = p_couple_id
    AND sender_id != v_user_id
    AND read_at IS NULL;
    
    RETURN v_count;
END;
$$;

-- Función para marcar toques como leídos
CREATE OR REPLACE FUNCTION mark_touches_as_read(p_couple_id UUID)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_user_id UUID;
    v_updated INTEGER;
BEGIN
    v_user_id := auth.uid();
    
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Not authenticated';
    END IF;
    
    -- Verify membership
    IF NOT EXISTS (
        SELECT 1 FROM couple_members cm
        WHERE cm.couple_id = p_couple_id
        AND cm.user_id = v_user_id
    ) THEN
        RAISE EXCEPTION 'Not a member of this couple space';
    END IF;
    
    -- Mark all touches NOT sent by current user as read
    UPDATE quick_touches
    SET read_at = NOW()
    WHERE couple_id = p_couple_id
    AND sender_id != v_user_id
    AND read_at IS NULL;
    
    GET DIAGNOSTICS v_updated = ROW_COUNT;
    RETURN v_updated;
END;
$$;

-- ============================================
-- PASO 4: CREAR POLÍTICAS RLS SIMPLIFICADAS
-- ============================================

-- Política SELECT: Usar función helper para evitar recursión
CREATE POLICY "quick_touches_select_policy" ON quick_touches
    FOR SELECT
    USING (is_couple_member(couple_id, auth.uid()));

-- Política INSERT: Solo miembros pueden insertar
CREATE POLICY "quick_touches_insert_policy" ON quick_touches
    FOR INSERT
    WITH CHECK (
        sender_id = auth.uid() 
        AND is_couple_member(couple_id, auth.uid())
    );

-- Política UPDATE: Solo para marcar como leído
CREATE POLICY "quick_touches_update_policy" ON quick_touches
    FOR UPDATE
    USING (is_couple_member(couple_id, auth.uid()))
    WITH CHECK (is_couple_member(couple_id, auth.uid()));

-- ============================================
-- PASO 5: GRANTS
-- ============================================

GRANT EXECUTE ON FUNCTION is_couple_member(UUID, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION get_couple_touches(UUID, INTEGER) TO authenticated;
GRANT EXECUTE ON FUNCTION get_last_received_touch(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION get_unread_touch_count(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION mark_touches_as_read(UUID) TO authenticated;

-- ============================================
-- VERIFICACIÓN
-- ============================================
-- Ejecuta esto para verificar que las políticas están correctas:
-- SELECT * FROM pg_policies WHERE tablename = 'quick_touches';
