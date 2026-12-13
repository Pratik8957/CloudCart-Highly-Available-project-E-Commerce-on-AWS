output "website_url" {
  description = "Open this in the browser (CloudFront, or the ALB if CloudFront is disabled)."
  value       = var.enable_cloudfront ? "https://${aws_cloudfront_distribution.main[0].domain_name}" : "http://${aws_lb.main.dns_name}"
}

output "alb_url" {
  value = "http://${aws_lb.main.dns_name}"
}

output "asg_name" {
  value = aws_autoscaling_group.app.name
}

output "target_group_arn" {
  value = aws_lb_target_group.app.arn
}

output "db_identifier" {
  value = aws_db_instance.main.identifier
}

output "rds_endpoint" {
  value = aws_db_instance.main.address
}

output "assets_bucket" {
  value = aws_s3_bucket.assets.bucket
}

output "db_secret_name" {
  value = aws_secretsmanager_secret.db.name
}

output "sns_topic_arn" {
  value = aws_sns_topic.alerts.arn
}

output "dashboard_url" {
  value = "https://${var.aws_region}.console.aws.amazon.com/cloudwatch/home?region=${var.aws_region}#dashboards/dashboard/${aws_cloudwatch_dashboard.main.dashboard_name}"
}
