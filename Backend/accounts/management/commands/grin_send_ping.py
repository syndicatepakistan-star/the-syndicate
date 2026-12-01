from django.core.management.base import BaseCommand

from accounts.grin_webhooks import grin_configured, send_grin_ping


class Command(BaseCommand):
  help = "Send a signed GRIN ping webhook (sale-verification go-live gate)."

  def handle(self, *args, **options):
    if not grin_configured():
      self.stderr.write(
        self.style.ERROR(
          "GRIN not configured. Set GRIN_STORE_ID and GRIN_WEBHOOK_SECRET in the environment."
        )
      )
      return
    result = send_grin_ping()
    if result.get("ok"):
      self.stdout.write(
        self.style.SUCCESS(
          f"GRIN ping accepted (event_id={result.get('event_id')} status={result.get('status_code')})"
        )
      )
      return
    self.stderr.write(
      self.style.ERROR(
        f"GRIN ping failed: {result.get('error') or result.get('body') or result}"
      )
    )
