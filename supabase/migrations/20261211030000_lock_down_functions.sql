-- Helper functions are for signed-in users only. Supabase grants EXECUTE to
-- anon by default, so revoke it explicitly. Each function already returns
-- nothing useful without a membership; this removes the public endpoints.
revoke execute on function public.has_role(uuid, public.app_role[]) from public, anon;
revoke execute on function public.can_view_clip(uuid) from public, anon;
revoke execute on function public.can_view_attachment(uuid) from public, anon;
revoke execute on function public.coach_restriction(uuid) from public, anon;
revoke execute on function public.team_directory(uuid) from public, anon;
revoke execute on function public.accept_invites() from public, anon;

grant execute on function public.has_role(uuid, public.app_role[]) to authenticated;
grant execute on function public.can_view_clip(uuid) to authenticated;
grant execute on function public.can_view_attachment(uuid) to authenticated;
grant execute on function public.coach_restriction(uuid) to authenticated;
grant execute on function public.team_directory(uuid) to authenticated;
grant execute on function public.accept_invites() to authenticated;
