"""Bearer auth for GRIN brand-hosted Custom Platform APIs."""

from __future__ import annotations

from django.conf import settings
from rest_framework import authentication, exceptions, permissions


class GrinApiKeyAuthentication(authentication.BaseAuthentication):
  """
  Authorization: Bearer <GRIN_API_KEY>

  Same token for every brand-hosted endpoint (products, discounts, orders, collections).
  """

  keyword = "bearer"

  def authenticate(self, request):
    header = authentication.get_authorization_header(request).decode("utf-8")
    if not header:
      raise exceptions.AuthenticationFailed("Missing Authorization Bearer token")
    parts = header.split()
    if len(parts) != 2 or parts[0].lower() != self.keyword:
      raise exceptions.AuthenticationFailed("Expected Authorization: Bearer <api_key>")
    token = parts[1].strip()
    expected = (getattr(settings, "GRIN_API_KEY", "") or "").strip()
    if not expected:
      raise exceptions.AuthenticationFailed("GRIN API key is not configured on this server")
    if not token or token != expected:
      raise exceptions.AuthenticationFailed("Invalid API key")
    return (GrinApiPrincipal(), None)


class GrinApiPrincipal:
  """Anonymous stand-in user for GRIN server-to-server calls."""

  is_authenticated = True
  is_anonymous = False
  pk = None
  id = None
  username = "grin-platform"

  def __str__(self) -> str:
    return self.username


class IsGrinApiAuthenticated(permissions.BasePermission):
  def has_permission(self, request, view) -> bool:
    return bool(request.user) and isinstance(request.user, GrinApiPrincipal)
