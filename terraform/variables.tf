variable "aws_region" {
  description = "AWS region for all regional resources."
  type        = string
  default     = "ap-south-1"
}

variable "project_name" {
  description = "Prefix for resource names (lowercase letters, numbers, hyphens)."
  type        = string
  default     = "cloudcart"

  validation {
    condition     = can(regex("^[a-z][a-z0-9-]{2,19}$", var.project_name))
    error_message = "project_name must be 3-20 characters: lowercase letters, numbers, hyphens."
  }
}

variable "alert_email" {
  description = "Email address for SNS alerts. You must click the confirmation link AWS sends."
  type        = string

  validation {
    condition     = can(regex("^[^@ ]+@[^@ ]+\\.[^@ ]+$", var.alert_email))
    error_message = "alert_email must be a valid email address."
  }
}

variable "vpc_cidr" {
  type    = string
  default = "10.0.0.0/16"
}

variable "app_port" {
  type    = number
  default = 3000
}

variable "instance_type" {
  type    = string
  default = "t3.micro"
}

variable "asg_min_size" {
  type    = number
  default = 2
}

variable "asg_desired_capacity" {
  type    = number
  default = 2
}

variable "asg_max_size" {
  type    = number
  default = 4
}

variable "cpu_target" {
  description = "Target average CPU (%) for target tracking scaling."
  type        = number
  default     = 50
}

variable "cpu_alarm_threshold" {
  description = "Average CPU (%) that triggers the SNS email."
  type        = number
  default     = 70
}

variable "db_instance_class" {
  type    = string
  default = "db.t3.micro"
}

variable "db_engine_version" {
  type    = string
  default = "8.4"
}

variable "db_multi_az" {
  description = "Keep true for the practical. false halves database cost but removes failover."
  type        = bool
  default     = true
}

variable "db_backup_retention_days" {
  description = "AWS Free plan accounts reject values above 1."
  type        = number
  default     = 1
}

variable "enable_cloudfront" {
  description = "Set false only if AWS refuses to create CloudFront on an unverified account."
  type        = bool
  default     = true
}

variable "nat_gateway_per_az" {
  description = "true = one NAT Gateway per AZ (more resilient, costs more)."
  type        = bool
  default     = false
}

variable "restrict_alb_to_cloudfront" {
  description = "true = the ALB accepts traffic only from CloudFront."
  type        = bool
  default     = false
}
