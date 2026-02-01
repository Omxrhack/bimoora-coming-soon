-- Función para desactivar un espacio de pareja (bypass RLS con SECURITY DEFINER)
-- También retorna el email del partner para enviar notificación
-- Guarda quién desactivó para que solo el otro pueda reactivar
CREATE OR REPLACE FUNCTION public.deactivate_couple_space(
  p_space_id UUID
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID;
  v_partner_email TEXT;
  v_partner_name TEXT;
  v_space_title TEXT;
  v_is_member BOOLEAN;
BEGIN
  -- Obtener el usuario autenticado
  v_user_id := auth.uid();
  
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  -- Verificar que el usuario es miembro del espacio
  SELECT EXISTS(
    SELECT 1 FROM public.couple_members 
    WHERE couple_id = p_space_id 
    AND user_id = v_user_id 
    AND left_at IS NULL
  ) INTO v_is_member;

  IF NOT v_is_member THEN
    RAISE EXCEPTION 'Not a member of this space';
  END IF;

  -- Obtener el título del espacio
  SELECT title INTO v_space_title
  FROM public.couple_spaces
  WHERE id = p_space_id;

  -- Obtener email y nombre del partner (el otro miembro que no es el usuario actual)
  SELECT 
    au.email,
    COALESCE(p.display_name, p.username, 'Usuario')
  INTO v_partner_email, v_partner_name
  FROM public.couple_members cm
  JOIN auth.users au ON au.id = cm.user_id
  LEFT JOIN public.profiles p ON p.id = cm.user_id
  WHERE cm.couple_id = p_space_id 
    AND cm.user_id != v_user_id 
    AND cm.left_at IS NULL
  LIMIT 1;

  -- Actualizar el estado del espacio a 'paused' y guardar quién lo desactivó
  UPDATE public.couple_spaces
  SET 
    status = 'paused',
    deactivated_by = v_user_id,
    updated_at = NOW()
  WHERE id = p_space_id;

  -- Retornar información del partner para notificación
  RETURN json_build_object(
    'success', true,
    'space_title', v_space_title,
    'partner_email', v_partner_email,
    'partner_name', v_partner_name
  );
END;
$$;

-- Dar permisos a usuarios autenticados
GRANT EXECUTE ON FUNCTION public.deactivate_couple_space(UUID) TO authenticated;


-- =====================================================
-- Función para REACTIVAR un espacio de pareja
-- Solo puede reactivar quien NO lo desactivó
-- =====================================================
CREATE OR REPLACE FUNCTION public.reactivate_couple_space(
  p_space_id UUID
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID;
  v_deactivated_by UUID;
  v_partner_email TEXT;
  v_partner_name TEXT;
  v_space_title TEXT;
  v_space_status TEXT;
  v_is_member BOOLEAN;
BEGIN
  -- Obtener el usuario autenticado
  v_user_id := auth.uid();
  
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  -- Verificar que el usuario es miembro del espacio
  SELECT EXISTS(
    SELECT 1 FROM public.couple_members 
    WHERE couple_id = p_space_id 
    AND user_id = v_user_id 
    AND left_at IS NULL
  ) INTO v_is_member;

  IF NOT v_is_member THEN
    RAISE EXCEPTION 'Not a member of this space';
  END IF;

  -- Obtener info del espacio
  SELECT title, status, deactivated_by 
  INTO v_space_title, v_space_status, v_deactivated_by
  FROM public.couple_spaces
  WHERE id = p_space_id;

  -- Verificar que el espacio está pausado
  IF v_space_status != 'paused' THEN
    RAISE EXCEPTION 'Space is not paused';
  END IF;

  -- Verificar que el usuario NO fue quien desactivó
  IF v_deactivated_by = v_user_id THEN
    RAISE EXCEPTION 'Only the other member can reactivate this space';
  END IF;

  -- Obtener email y nombre del partner (quien desactivó)
  SELECT 
    au.email,
    COALESCE(p.display_name, p.username, 'Usuario')
  INTO v_partner_email, v_partner_name
  FROM public.couple_members cm
  JOIN auth.users au ON au.id = cm.user_id
  LEFT JOIN public.profiles p ON p.id = cm.user_id
  WHERE cm.couple_id = p_space_id 
    AND cm.user_id != v_user_id 
    AND cm.left_at IS NULL
  LIMIT 1;

  -- Reactivar el espacio
  UPDATE public.couple_spaces
  SET 
    status = 'active',
    deactivated_by = NULL,
    updated_at = NOW()
  WHERE id = p_space_id;

  -- Retornar información del partner para notificación
  RETURN json_build_object(
    'success', true,
    'space_title', v_space_title,
    'partner_email', v_partner_email,
    'partner_name', v_partner_name
  );
END;
$$;

-- Dar permisos a usuarios autenticados
GRANT EXECUTE ON FUNCTION public.reactivate_couple_space(UUID) TO authenticated;


-- =====================================================
-- Agregar columna deactivated_by si no existe
-- =====================================================
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'couple_spaces' 
    AND column_name = 'deactivated_by'
  ) THEN
    ALTER TABLE public.couple_spaces 
    ADD COLUMN deactivated_by UUID REFERENCES auth.users(id);
  END IF;
END $$;
