terraform {
  required_version = ">= 1.6.0"
  required_providers {
    cloudflare = {
      source  = "cloudflare/cloudflare"
      version = "~> 4.40"
    }
  }
}

variable "account_id" {
  type        = string
  description = "Cloudflare Account ID owning the private R2 bucket and edge Worker."
}

variable "zone_id" {
  type        = string
  description = "Cloudflare DNS Zone ID for custom domain routing."
}

variable "hostname" {
  type        = string
  description = "Public HTTPS hostname (e.g. app.example.com)."
}

variable "preview_token" {
  type        = string
  sensitive   = true
  description = "Shared HMAC/bearer token guarding /previews/* mounts (RFC-002)."
}

# Equivalent to AWS Private S3 Bucket (BLOCK_ALL + 14-day /previews/* lifecycle)
resource "cloudflare_r2_bucket" "spa_artifacts" {
  account_id = var.account_id
  name       = "build-once-spa-artifacts"
  location   = "WNAM"
}

resource "cloudflare_workers_script" "spa_edge_router" {
  account_id = var.account_id
  name       = "build-once-spa-edge-router"
  module     = true
  content    = file("${path.module}/worker/edgeRouter.ts")

  r2_bucket_binding {
    name        = "SPA_BUCKET"
    bucket_name = cloudflare_r2_bucket.spa_artifacts.name
  }

  secret_text_binding {
    name = "PREVIEW_TOKEN"
    text = var.preview_token
  }
}

resource "cloudflare_workers_route" "spa_route" {
  zone_id     = var.zone_id
  pattern     = "${var.hostname}/*"
  script_name = cloudflare_workers_script.spa_edge_router.name
}
