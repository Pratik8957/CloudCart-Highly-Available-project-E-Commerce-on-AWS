locals {
  content_types = {
    css = "text/css; charset=utf-8"
    js  = "application/javascript; charset=utf-8"
    svg = "image/svg+xml"
    png = "image/png"
    jpg = "image/jpeg"
  }
}

# ---------- Static assets and product images (read by CloudFront) ----------

resource "aws_s3_bucket" "assets" {
  bucket        = "${local.name}-assets-${random_id.suffix.hex}"
  force_destroy = true
}

resource "aws_s3_bucket_public_access_block" "assets" {
  bucket                  = aws_s3_bucket.assets.id
  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}

resource "aws_s3_object" "static" {
  for_each = fileset("${path.module}/../frontend", "{css,js,assets}/**")

  bucket        = aws_s3_bucket.assets.id
  key           = "static/${each.value}"
  source        = "${path.module}/../frontend/${each.value}"
  source_hash   = filemd5("${path.module}/../frontend/${each.value}")
  content_type  = lookup(local.content_types, reverse(split(".", each.value))[0], "application/octet-stream")
  cache_control = "public, max-age=300"
}

# ---------- Private bucket holding the application package ----------

resource "aws_s3_bucket" "artifacts" {
  bucket        = "${local.name}-artifacts-${random_id.suffix.hex}"
  force_destroy = true
}

resource "aws_s3_bucket_public_access_block" "artifacts" {
  bucket                  = aws_s3_bucket.artifacts.id
  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}

resource "aws_s3_object" "app" {
  bucket      = aws_s3_bucket.artifacts.id
  key         = "app/cloudcart-${data.archive_file.app.output_md5}.zip"
  source      = data.archive_file.app.output_path
  source_hash = data.archive_file.app.output_md5
}
