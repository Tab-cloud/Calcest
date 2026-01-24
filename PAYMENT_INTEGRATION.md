# Calcest 支付集成指南

本项目提供了两种 Stripe 支付集成方式：

## 方式 1: Stripe Checkout（推荐）✅

**这是最简单的方式，会自动跳转到 Stripe 托管的支付页面。**

### 特点
- ✅ **开箱即用** - 无需前端集成，只需一个 URL 跳转
- ✅ **Stripe 托管** - 用户在 Stripe 的安全页面输入支付信息
- ✅ **自动处理** - 银行卡验证、3D Secure、支付失败处理等
- ✅ **多种支付方式** - 支持信用卡、借记卡、Apple Pay、Google Pay 等
- ✅ **响应式设计** - 完美支持移动端和桌面端

### 使用流程

#### 1. 创建支付请求

```bash
POST https://calcest.getaizest.com/api/v1/payments/checkout
Content-Type: application/json
X-API-Key: your_project_api_key

{
  "customerId": "uuid-of-customer",
  "amount": 99.00,
  "currency": "CNY",
  "successUrl": "https://your-site.com/success",
  "cancelUrl": "https://your-site.com/cancel",
  "metadata": {
    "description": "Premium Plan subscription"
  }
}
```

#### 2. 获取支付 URL

响应示例：
```json
{
  "success": true,
  "data": {
    "checkoutUrl": "https://checkout.stripe.com/pay/xxxxxx",
    "sessionId": "cs_test_xxxxx"
  }
}
```

#### 3. 跳转到支付页面

```javascript
// 前端代码
const response = await fetch('/api/create-checkout', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ amount: 99, customerId: 'xxx' })
});

const { data } = await response.json();

// 直接跳转到 Stripe 支付页面
window.location.href = data.checkoutUrl;
```

#### 4. 用户完成支付

- 用户在 Stripe 页面输入银行卡信息
- Stripe 自动处理验证（包括3D Secure）
- 支付成功后自动重定向到 `successUrl`
- 支付取消或失败则重定向到 `cancelUrl`

#### 5. Webhook 通知（可选）

支付成功后，Stripe 会发送 webhook 到您配置的 URL，您可以通过以下方式处理：

```typescript
// Webhook 处理
app.post('/webhook', async (req, res) => {
  const event = stripe.constructWebhookEvent(req.body, signature, webhookSecret);

  if (event.type === 'checkout.session.completed') {
    const session = event.data.object;
    // 更新订单状态为 PAID
  }

  res.json({ received: true });
});
```

---

## 方式 2: Stripe Payment Intent（高级）

**需要前端集成 Stripe.js，适合需要自定义支付体验的场景。**

### 特点
- 🔧 **完全自定义** - 可以构建自己的支付表单和UI
- 🔧 **更多控制** - 精确控制支付流程的每个环节
- ❌ **复杂度高** - 需要处理支付元素、验证、错误等
- ❌ **需要PCI合规** - 如果自定义支付表单

### 使用流程

#### 1. 创建 Payment Intent

```bash
POST https://calcest.getaizest.com/api/v1/payments
Content-Type: application/json
X-API-Key: your_project_api_key

{
  "customerId": "uuid-of-customer",
  "amount": 99.00,
  "currency": "CNY",
  "productId": "uuid-of-product"
}
```

#### 2. 获取 Client Secret

响应示例：
```json
{
  "success": true,
  "data": {
    "id": "order-uuid",
    "orderNo": "ORD-XXXX",
    "status": "PENDING",
    "clientSecret": "pi_xxx_secret_xxx",
    "stripePaymentIntentId": "pi_xxx"
  }
}
```

#### 3. 前端集成 Stripe.js

```html
<!-- 1. 引入 Stripe.js -->
<script src="https://js.stripe.com/v3/"></script>

<!-- 2. 创建支付表单 -->
<form id="payment-form">
  <div id="card-element">
    <!-- Stripe Elements 会在这里创建一个安全的输入框 -->
  </div>
  <button id="submit-payment">支付 $99.00</button>
  <div id="error-message"></div>
</form>

<script>
// 3. 初始化 Stripe
const stripe = Stripe('pk_test_your_publishable_key');
const elements = stripe.elements({
  fonts: [{ cssSrc: 'https://fonts.googleapis.com/css?family=Roboto' }]
});

// 4. 创建卡片元素
const cardElement = elements.create('card', {
  style: {
    base: {
      fontSize: '16px',
      color: '#424770',
      '::placeholder': { color: '#aab7c4' }
    }
  }
});
cardElement.mount('#card-element');

// 5. 处理支付表单提交
const form = document.getElementById('payment-form');
form.addEventListener('submit', async (event) => {
  event.preventDefault();

  const { error, paymentIntent } = await stripe.confirmCardPayment(
    '{{clientSecret}}',  // 从后端获取的 clientSecret
    {
      payment_method: {
        card: cardElement,
        billing_details: { name: 'Customer Name' }
      }
    }
  );

  if (error) {
    // 显示错误信息
    document.getElementById('error-message').textContent = error.message;
  } else if (paymentIntent.status === 'succeeded') {
    // 支付成功
    window.location.href = '/success';
  }
});
</script>
```

#### 6. 用户输入支付信息

用户在您网站的支付表单中输入：
- 银行卡号
- 过期日期
- CVC 安全码

#### 7. Stripe 处理支付

- Stripe.js 安全地收集支付信息
- 如果需要3D Secure验证，会弹出银行验证窗口
- 支付完成后通过 webhook 通知后端

---

## 对比总结

| 特性 | Stripe Checkout | Stripe Payment Intent |
|------|-----------------|----------------------|
| **实现难度** | ⭐ 简单 | ⭐⭐⭐ 复杂 |
| **前端代码** | 只需跳转 URL | 需要 Stripe.js 集成 |
| **支付页面** | Stripe 托管 | 自己构建 |
| **支付流程** | 自动处理 | 需要手动处理 |
| **适用场景** | 大多数项目 | 需要高度自定义 |
| **PCI合规** | ✅ 自动合规 | 需要关注 |
| **移动端** | ✅ 完美支持 | 需要自己适配 |

---

## 推荐方案

### 使用 Stripe Checkout（方式1）如果：
- ✅ 您想快速集成支付功能
- ✅ 您不需要自定义支付流程
- ✅ 您想要简单、安全的解决方案
- ✅ **大多数项目应该选择这个方式**

### 使用 Payment Intent（方式2）如果：
- ✅ 您需要完全自定义支付体验
- ✅ 您想在同一个页面完成支付而不跳转
- ✅ 您有经验的前端团队可以处理支付集成
- ✅ 您需要特殊的支付流程逻辑

---

## Stripe 密钥配置

在使用支付功能之前，您需要在 **设置页面** 配置 Stripe 密钥：

### 测试环境密钥（开发用）
```
Publishable Key: pk_test_xxxxxxxxxxxxx
Secret Key: sk_test_xxxxxxxxxxxxx
Webhook Secret: whsec_xxxxxxxxxxxxx
```

### 生产环境密钥（正式用）
```
Publishable Key: pk_live_xxxxxxxxxxxxx
Secret Key: sk_live_xxxxxxxxxxxxx
Webhook Secret: whsec_xxxxxxxxxxxxx
```

### 获取密钥步骤：
1. 登录 [Stripe Dashboard](https://dashboard.stripe.com/)
2. 进入 **Developers** → **API keys**
3. 复制 **Publishable key** 和 **Secret key**
4. 进入 **Developers** → **Webhooks** 添加 webhook endpoint
5. 复制 **Signing secret**

---

## Webhook 配置（重要）

支付成功后，Stripe 需要通知您的系统更新订单状态。

### 配置 Webhook URL

在 Stripe Dashboard 中添加：
```
https://calcest.getaizest.com/api/webhook/stripe
```

### 监听的事件
- `checkout.session.completed` - Checkout 支付完成
- `payment_intent.succeeded` - Payment 支付成功
- `payment_intent.failed` - 支付失败

### 测试 Webhook
使用 Stripe CLI 测试：
```bash
stripe listen --forward-to localhost:7002/api/webhook/stripe
stripe trigger checkout.session.completed
```

---

## 常见问题

### Q1: 支付时显示 "Stripe is not configured"
**A:** 需要在管理后台的 Settings 页面配置 Stripe 密钥（需要 SUPER_ADMIN 权限）

### Q2: 支付成功但订单状态没更新
**A:** 检查 Webhook 是否正确配置，以及 Stripe Dashboard 中 Webhook endpoint 是否正常

### Q3: 测试支付使用什么卡号？
**A:** Stripe 提供了测试卡号：
- 成功: `4242 4242 4242 4242`
- 失败: `4000 0000 0000 0002`
- 需要3D验证: `4000 0025 0000 3155`

过期日期：任意未来日期（如 12/34）
CVC：任意3位数字（如 123）

### Q4: 支持哪些支付方式？
**A:** Stripe Checkout 支持：
- 信用卡/借记卡（Visa, MasterCard, Amex 等）
- Apple Pay
- Google Pay
- Alipay（中国用户）
- WeChat Pay（中国用户）
- 以及其他30+种支付方式

---

## 完整示例代码

### 示例 1: Stripe Checkout (推荐)

```javascript
// 后端：创建支付
app.post('/api/create-checkout', async (req, res) => {
  const response = await fetch('https://calcest.getaizest.com/api/v1/payments/checkout', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-API-Key': process.env.STRIPE_API_KEY
    },
    body: JSON.stringify({
      customerId: req.user.id,
      amount: 99.00,
      currency: 'CNY',
      successUrl: `${process.env.BASE_URL}/success?session_id={CHECKOUT_SESSION_ID}`,
      cancelUrl: `${process.env.BASE_URL}/pricing`
    })
  });

  const { data } = await response.json();
  res.json({ checkoutUrl: data.checkoutUrl });
});

// 前端：跳转支付
fetch('/api/create-checkout', { method: 'POST', ... })
  .then(res => res.json())
  .then(({ checkoutUrl }) => {
    window.location.href = checkoutUrl;  // 跳转到 Stripe 支付页面
  });
```

### 示例 2: Payment Intent (高级)

```javascript
// 后端：创建 PaymentIntent
app.post('/api/create-payment-intent', async (req, res) => {
  const response = await fetch('https://calcest.getaizest.com/api/v1/payments', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-API-Key': process.env.STRIPE_API_KEY
    },
    body: JSON.stringify({
      customerId: req.user.id,
      amount: 99.00,
      currency: 'CNY'
    })
  });

  const { data } = await response.json();
  res.json({ clientSecret: data.clientSecret });
});

// 前端：使用 Stripe.js 确认支付
const stripe = Stripe('pk_test_xxx');
const { error, paymentIntent } = await stripe.confirmCardPayment(clientSecret, {
  payment_method: { card: cardElement }
});
```

---

## 获取帮助

如有问题，请联系：
- 技术文档: https://stripe.com/docs
- API 文档: https://stripe.com/docs/api
- 测试卡号: https://stripe.com/docs/testing
