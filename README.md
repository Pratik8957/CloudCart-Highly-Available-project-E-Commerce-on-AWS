# CloudCart: Highly Available E-Commerce on AWS

Node.js + Express + Sequelize + MySQL store, deployed with Terraform across two Availability Zones.

## 0. Do this tonight, in order

1. Install the tools (section 3) and run `aws configure`.
2. Deploy (section 4). Allow roughly 20-30 minutes; RDS Multi-AZ and CloudFront are slow.
3. Click **Confirm subscription** in the AWS email, or no alerts arrive.
4. Rehearse Demos 1-9 (section 6) once.
5. Decide whether to leave it running overnight (section 8) or destroy and re-apply in the morning.

### What has and has not been tested

| Tested | Not tested |
|---|---|
| App against a real MariaDB database (not RDS MySQL): all APIs, validation, concurrent orders from two servers, database outage and recovery | **Terraform has not been run, not even `terraform validate`** |
| Shop flow in a headless browser, desktop and mobile width | Nothing has been deployed to AWS |
| Instance-info code with a stand-in for the EC2 metadata service | Real IMDSv2 on EC2 |
| Shell script syntax, Terraform cross-references | The EC2 boot script on Amazon Linux |

So treat the infrastructure as *configured*, not *deployed*, until your own `apply` succeeds.

## 1. Architecture

```
Users
  | HTTPS
CloudFront ---- /static/* ----> S3 (images, CSS, JS)
  | default and /api/* (caching disabled), HTTP
Application Load Balancer (public subnets, AZ-a + AZ-b)
  |
Target Group (health check /api/health, round robin, no stickiness)
  |
Auto Scaling Group (min 2, desired 2, max 4)
  |---------------------------|
EC2 AZ-a (private)        EC2 AZ-b (private)
Node.js + Express         Node.js + Express
  |---------------------------|
              |
      RDS MySQL Multi-AZ (private; standby in the other AZ)

CloudWatch (dashboard, alarms) --> SNS --> Email
```

Design points worth saying in the viva:

- **Stateless servers.** The cart lives in the browser and orders live in RDS, so any server can answer any request.
- **Health check is shallow on purpose.** `/api/health` returns 200 while Express is serving, and reports the database state. If it failed during a database failover, the ASG would replace every server at once. `/api/health?deep=1` returns 503 when the database is down.
- **Safe startup.** Servers booting together take turns through a MySQL named lock, then create only missing tables and products. Nothing is dropped.
- **Safe checkout.** One transaction with row locks; prices come from the database, so the browser cannot change them.
- **No SSH.** Shell access is through Systems Manager; no keys, no port 22.

## 2. Files

| File | Purpose |
|---|---|
| `terraform/provider.tf` | Terraform and AWS provider versions, default tags |
| `terraform/variables.tf` | All settings |
| `terraform/main.tf` | Shared values; zips the application |
| `terraform/networking.tf` | VPC, subnets, IGW, NAT, routes, S3 endpoint |
| `terraform/security.tf` | Security groups, Secrets Manager, IAM role and profile |
| `terraform/alb.tf` | Load balancer, target group, listener, health check |
| `terraform/ec2.tf` | Launch template (IMDSv2 required) |
| `terraform/autoscaling.tf` | Auto Scaling Group and CPU target tracking |
| `terraform/database.tf` | RDS MySQL Multi-AZ and subnet group |
| `terraform/s3.tf` | Asset bucket, artifact bucket, uploads |
| `terraform/cloudfront.tf` | Distribution with ALB and S3 origins |
| `terraform/monitoring.tf` | Alarms and dashboard |
| `terraform/sns.tf` | Topic, email subscription, scaling notifications |
| `terraform/outputs.tf` | URLs and names you need for the demo |
| `terraform/terraform.tfvars.example` | Template for your settings |
| `backend/server.js` | Startup, database retry, graceful shutdown |
| `backend/app.js` | Express app, routes, static files |
| `backend/config/database.js` | Sequelize connection pool from environment variables |
| `backend/models/` | `Product`, `Order`, `OrderItem`, and `index.js` (relationships) |
| `backend/controllers/` | Product, order and infrastructure logic |
| `backend/routes/` | URL to controller mapping |
| `backend/services/instanceMetadata.js` | IMDSv2 token and metadata calls |
| `backend/middleware/errorHandler.js` | Consistent JSON errors |
| `backend/scripts/seed.js` | Creates tables and 16 products (repeatable) |
| `backend/scripts/showOrders.js` | Prints stored orders (Demo 3) |
| `backend/package.json`, `package-lock.json`, `.env.example` | Dependencies and configuration template |
| `frontend/*.html` | Home, products, product details, cart, checkout, confirmation |
| `frontend/js/`, `frontend/css/` | Page behaviour and styling |
| `frontend/assets/images/` | Original SVG product illustrations (not photographs) |
| `scripts/user_data.sh` | EC2 boot script |
| `scripts/deploy.ps1`, `deploy.sh` | One-command deployment |

## 3. Prerequisites (Windows PowerShell)

```powershell
winget install Hashicorp.Terraform
winget install Amazon.AWSCLI
# close and reopen PowerShell, then:
terraform version
aws --version
aws configure            # access key, secret key, region ap-south-1, output json
aws sts get-caller-identity
```

Use an IAM user or role that can create VPC, EC2, ELB, Auto Scaling, RDS, S3, CloudFront, CloudWatch, SNS, IAM, Secrets Manager and SSM parameter reads. Never paste access keys into the project.

**Check your account type now.** If it is on the AWS **Free plan** (opened after July 2025), AWS can reject some settings with `FreeTierRestrictionError`. The project already uses micro instance sizes and 1-day backups. If Multi-AZ or anything else is still refused, upgrade to the Paid plan in the console (billing applies once credits run out). `db_multi_az = false` also avoids it, but then you cannot demonstrate database Multi-AZ.

## 4. Deploy

PowerShell, from the `cloudcart` folder (in CMD use `copy` the same way):

```powershell
cd terraform
copy terraform.tfvars.example terraform.tfvars
notepad terraform.tfvars      # put your real email in alert_email

terraform init
terraform fmt
terraform validate
terraform plan -out=tfplan
terraform apply tfplan
terraform output
```

No local `npm install` is needed: each server installs its own dependencies.

After `apply`, servers need about 3-5 minutes more. Check:

```powershell
$TG = terraform output -raw target_group_arn
aws elbv2 describe-target-health --target-group-arn $TG --query "TargetHealthDescriptions[].[Target.Id,TargetHealth.State]" --output table
```

Both targets should show `healthy`.

**If you change code later**, run `terraform apply` again. It uploads a new package and replaces servers one at a time. Browser CSS/JS may stay cached for about 5 minutes.

## 5. Test the APIs

PowerShell (run inside `terraform`):

```powershell
$URL = terraform output -raw website_url
Invoke-RestMethod "$URL/api/health"
Invoke-RestMethod "$URL/api/products" | Format-Table id, name, price, category
Invoke-RestMethod "$URL/api/products/1"
Invoke-RestMethod "$URL/api/products/search?q=leather"
Invoke-RestMethod "$URL/api/instance-info"

$body = @{ customerName = "Demo Student"; customerEmail = "demo@example.com"
           items = @(@{ productId = 1; quantity = 2 }) } | ConvertTo-Json -Depth 3
$order = Invoke-RestMethod -Method Post -Uri "$URL/api/orders" -ContentType "application/json" -Body $body
Invoke-RestMethod "$URL/api/orders/$($order.id)"
```

CMD (replace the URL with your `website_url`):

```bat
set URL=https://YOUR-DISTRIBUTION.cloudfront.net
curl %URL%/api/health
curl %URL%/api/products
curl %URL%/api/instance-info
curl -X POST %URL%/api/orders -H "Content-Type: application/json" -d "{\"customerName\":\"Demo\",\"customerEmail\":\"demo@example.com\",\"items\":[{\"productId\":1,\"quantity\":1}]}"
```

## 6. Demonstration plan

Before you start: open tabs for the website, EC2 Instances, EC2 Auto Scaling Groups, Target Groups, the CloudWatch dashboard and your email.

**Demo 1: Homepage.** Open `website_url`. Show the categories, product cards and search.

**Demo 2: Shopping.** Filter by category, search `leather`, open a product, add items, change quantities and remove one. Show the total updating.

**Demo 3: Order stored in MySQL.** Checkout with made-up details and note the order ID. Then EC2 console > select a `cloudcart-app` instance > **Connect** > **Session Manager** > **Connect**, and run:

```bash
sudo cloudcart-db
```

The order appears in the `orders` and `order_items` tables. The database is private, so you query it from inside the VPC.

**Demo 4: Instance ID and AZ.** Scroll to **Infrastructure Status** and click **Refresh Server Information**.

**Demo 5: 10 requests.** Click **Generate 10 Requests**. Show the history table and the count per instance. Say: the ALB balances requests but does not guarantee a new instance every time.

**Demo 6: Two AZs.** EC2 console > Instances: show two running `cloudcart-app` instances and their **Availability Zone** column. Also show RDS > `cloudcart-db` > Multi-AZ: Yes.

**Demo 7: Self-healing.** Copy one instance ID and terminate it:

```powershell
aws ec2 terminate-instances --region ap-south-1 --instance-ids i-REPLACE_ME
```

Refresh the website immediately: it still works from the other instance. Open Auto Scaling Groups > `cloudcart-asg` > **Activity** to show the replacement. It usually takes a few minutes to become healthy. You should also get SNS emails.

**Demo 8: Target health.** EC2 > Target Groups > `cloudcart-tg` > **Targets**. Show healthy, draining or initial states.

**Demo 9: Dashboard and SNS.** Run `terraform output dashboard_url` and open it. Then create load (section 7) and wait for the `high-cpu` alarm email.

To trigger the **unhealthy target** alarm instead, stop the app on one instance:

```powershell
aws ssm send-command --region ap-south-1 --document-name AWS-RunShellScript --instance-ids i-REPLACE_ME --parameters "commands=systemctl stop cloudcart"
```

The ALB marks it unhealthy within about a minute and the ASG replaces it. Because replacement is quick, the CPU alarm is the more dependable email to show.

**Bonus: database failover.**

```powershell
aws rds reboot-db-instance --region ap-south-1 --db-instance-identifier cloudcart-db --force-failover
```

Expect a short period (often one to two minutes) where product and order calls fail, then recovery without redeploying.

## 7. Generate CPU load for Auto Scaling

Run this once. It loads every core on the current servers for 10 minutes:

```powershell
aws ssm send-command --region ap-south-1 --document-name AWS-RunShellScript --targets "Key=tag:Name,Values=cloudcart-app" --parameters "commands=cloudcart-stress"
```

- Average CPU rises well above the 50% target.
- After several minutes, desired capacity increases (up to 4). Watch the ASG **Activity** tab and the dashboard.
- The alarm at 70% sends the SNS email.
- Scale-in after the load stops is deliberately slow (often 15 minutes or more).

Rehearse this once so you know the timing, and start it early in your slot.

## 8. Cost

These are rough estimates from general knowledge for `ap-south-1`, **not checked against current prices**. Verify in the AWS Pricing Calculator.

| Component | Note | Rough US$/hour |
|---|---|---|
| RDS `db.t3.micro` Multi-AZ | Among the most expensive | 0.05 |
| NAT Gateway | Most expensive fixed item, plus data charges | 0.06 |
| Application Load Balancer | Plus usage units | 0.025 |
| 2 x EC2 `t3.micro` | Up to 4 when scaled | 0.025 |
| Public IPv4 addresses (3) | ALB and NAT | 0.015 |
| S3, CloudFront, SNS, Secrets Manager, alarms, detailed monitoring | Small at demo scale | under 0.01 |

Total: about **US$0.20 per hour, or US$4-5 per day**. CPU stress on t3 instances can add a little burst-credit charge.

Cheaper options: `db_multi_az = false` while rehearsing; keep `nat_gateway_per_az = false`; destroy when finished.

```powershell
terraform destroy
```

Destroy deletes the database and all orders. Re-applying takes another 20-30 minutes, so do it well before the exam and confirm the new SNS subscription again.

## 9. Troubleshooting

| Problem | Fix |
|---|---|
| `FreeTierRestrictionError` | See section 3 |
| CloudFront: account must be verified | Set `enable_cloudfront = false`, apply, use `alb_url`. Open an AWS Support case. Say honestly that CloudFront is configured but not deployed |
| 502/503, targets unhealthy | Wait 5 minutes. Then Session Manager: `sudo cat /var/log/cloudcart-setup.log` and `sudo journalctl -u cloudcart -n 50` |
| Images missing through CloudFront | Check `terraform output assets_bucket` contains `static/`, then wait a few minutes |
| No alert email | Confirm the SNS subscription; check spam |
| Session Manager button disabled | Wait a few minutes after launch; check the NAT Gateway exists |
| Instance info shows an error on your laptop | Expected: metadata exists only on EC2 |

## 10. Run locally (optional)

With MySQL 8 running and an empty `cloudcart` database:

```powershell
cd backend
npm ci
copy .env.example .env   # edit the database values
npm start
```

Open http://localhost:3000.

## 11. Honest limitations (good viva answers)

- CloudFront to ALB is HTTP. HTTPS there needs a domain and an ACM certificate.
- The ALB is publicly reachable for testing; `restrict_alb_to_cloudfront = true` closes that.
- One NAT Gateway is a single point of failure for outbound traffic, including booting new servers. `nat_gateway_per_az = true` fixes it.
- The app uses the database master user; production would use a limited user and rotate the password.
- Terraform state contains the database password, so never share or commit `terraform.tfstate`.
- There is no login, and no real payment.
