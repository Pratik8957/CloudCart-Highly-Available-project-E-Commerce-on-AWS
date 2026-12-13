resource "aws_cloudwatch_metric_alarm" "cpu_high" {
  alarm_name          = "${local.name}-high-cpu"
  alarm_description   = "Average EC2 CPU across the Auto Scaling Group is high"
  namespace           = "AWS/EC2"
  metric_name         = "CPUUtilization"
  dimensions          = { AutoScalingGroupName = aws_autoscaling_group.app.name }
  statistic           = "Average"
  period              = 60
  evaluation_periods  = 2
  threshold           = var.cpu_alarm_threshold
  comparison_operator = "GreaterThanThreshold"
  alarm_actions       = [aws_sns_topic.alerts.arn]
  ok_actions          = [aws_sns_topic.alerts.arn]
}

resource "aws_cloudwatch_metric_alarm" "unhealthy_hosts" {
  alarm_name        = "${local.name}-unhealthy-targets"
  alarm_description = "The ALB has at least one unhealthy target"
  namespace         = "AWS/ApplicationELB"
  metric_name       = "UnHealthyHostCount"
  dimensions = {
    LoadBalancer = aws_lb.main.arn_suffix
    TargetGroup  = aws_lb_target_group.app.arn_suffix
  }
  statistic           = "Maximum"
  period              = 60
  evaluation_periods  = 1
  threshold           = 0
  comparison_operator = "GreaterThanThreshold"
  treat_missing_data  = "notBreaching"
  alarm_actions       = [aws_sns_topic.alerts.arn]
  ok_actions          = [aws_sns_topic.alerts.arn]
}

locals {
  lb_dim  = ["LoadBalancer", aws_lb.main.arn_suffix]
  tg_dim  = ["TargetGroup", aws_lb_target_group.app.arn_suffix]
  asg_dim = ["AutoScalingGroupName", aws_autoscaling_group.app.name]

  widgets = [
    { title = "EC2 CPU Utilization (%)", stat = "Average", metric = concat(["AWS/EC2", "CPUUtilization"], local.asg_dim) },
    { title = "ALB Request Count", stat = "Sum", metric = concat(["AWS/ApplicationELB", "RequestCount"], local.lb_dim) },
    { title = "ALB Target Response Time (s)", stat = "Average", metric = concat(["AWS/ApplicationELB", "TargetResponseTime"], local.lb_dim) },
    { title = "Healthy Host Count", stat = "Minimum", metric = concat(["AWS/ApplicationELB", "HealthyHostCount"], local.tg_dim, local.lb_dim) },
    { title = "Unhealthy Host Count", stat = "Maximum", metric = concat(["AWS/ApplicationELB", "UnHealthyHostCount"], local.tg_dim, local.lb_dim) },
    { title = "ASG Desired Capacity", stat = "Average", metric = concat(["AWS/AutoScaling", "GroupDesiredCapacity"], local.asg_dim) },
    { title = "ASG InService Instances", stat = "Average", metric = concat(["AWS/AutoScaling", "GroupInServiceInstances"], local.asg_dim) },
  ]
}

resource "aws_cloudwatch_dashboard" "main" {
  dashboard_name = "${local.name}-dashboard"

  dashboard_body = jsonencode({
    widgets = [
      for i, w in local.widgets : {
        type   = "metric"
        x      = (i % 3) * 8
        y      = floor(i / 3) * 6
        width  = 8
        height = 6
        properties = {
          title   = w.title
          region  = var.aws_region
          view    = "timeSeries"
          period  = 60
          stat    = w.stat
          metrics = [w.metric]
        }
      }
    ]
  })
}
