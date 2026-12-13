# Latest Amazon Linux 2023 image
data "aws_ssm_parameter" "al2023" {
  name = "/aws/service/ami-amazon-linux-latest/al2023-ami-kernel-default-x86_64"
}

resource "aws_launch_template" "app" {
  name_prefix            = "${local.name}-lt-"
  image_id               = data.aws_ssm_parameter.al2023.value
  instance_type          = var.instance_type
  vpc_security_group_ids = [aws_security_group.app.id]
  update_default_version = true

  iam_instance_profile {
    arn = aws_iam_instance_profile.ec2.arn
  }

  # IMDSv2 only
  metadata_options {
    http_endpoint               = "enabled"
    http_tokens                 = "required"
    http_put_response_hop_limit = 1
  }

  monitoring {
    enabled = true # 1-minute CPU metrics so scaling reacts quickly (small extra cost)
  }

  # replace() strips Windows line endings, which would otherwise break the script on Linux.
  user_data = base64encode(replace(templatefile("${path.module}/../scripts/user_data.sh", {
    region          = var.aws_region
    artifact_bucket = aws_s3_bucket.artifacts.bucket
    artifact_key    = aws_s3_object.app.key
    secret_arn      = aws_secretsmanager_secret.db.arn
    db_host         = aws_db_instance.main.address
    db_port         = aws_db_instance.main.port
    db_name         = aws_db_instance.main.db_name
    db_user         = aws_db_instance.main.username
    app_port        = var.app_port
  }), "\r\n", "\n"))

  tag_specifications {
    resource_type = "instance"
    tags          = { Name = "${local.name}-app", Project = var.project_name }
  }
}
