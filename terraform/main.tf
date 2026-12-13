# Shared values and packaging of the application code.

data "aws_availability_zones" "available" {
  state = "available"

  filter {
    name   = "opt-in-status"
    values = ["opt-in-not-required"]
  }
}

resource "random_id" "suffix" {
  byte_length = 4
}

locals {
  name = var.project_name
  azs  = slice(data.aws_availability_zones.available.names, 0, 2)
  root = "${path.module}/.."

  # Everything the servers need, without local node_modules or .env files.
  app_files = [
    for f in fileset(local.root, "{backend,frontend}/**") : f
    if !strcontains(f, "node_modules/") && basename(f) != ".env" && !endswith(f, ".log") && basename(f) != ".DS_Store"
  ]
}

data "archive_file" "app" {
  type        = "zip"
  output_path = "${path.module}/build/app.zip"

  dynamic "source" {
    for_each = toset(local.app_files)
    content {
      filename = source.value
      content  = file("${local.root}/${source.value}")
    }
  }
}
