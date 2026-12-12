-- A-Shop API table grants.
-- RLS policies from 0001 decide which rows are visible; these grants decide
-- whether the anon/authenticated API roles may touch each table at all.
-- Arianet does not grant them automatically (REST returned 401 without them).
grant usage on schema public to anon, authenticated;
grant select on public.categories, public.brands, public.products,
  public.coupons, public.reviews, public.questions, public.banners
  to anon, authenticated;
grant select, insert, update, delete on public.categories, public.brands,
  public.products, public.coupons, public.banners, public.profiles,
  public.addresses, public.cart_items, public.favorites, public.reviews,
  public.questions to authenticated;
grant select, update on public.orders to authenticated;
grant select on public.order_items to authenticated;
