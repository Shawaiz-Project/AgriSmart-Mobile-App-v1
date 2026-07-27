const { z } = require('zod');
const email = z.string().trim().toLowerCase().email();
const password = z.string().min(6);
const uuid = z.string().uuid();
module.exports = {
  registerSchema: z.object({ name:z.string().min(2).max(80), email, password, role:z.enum(['farmer','buyer']).default('farmer') }),
  loginSchema: z.object({ email, password }),
  otpRequestSchema: z.object({ email, purpose:z.enum(['register','login','reset']).default('login') }),
  otpVerifySchema: z.object({ email, code:z.string().regex(/^\d{6}$/), purpose:z.enum(['register','login','reset']).default('login') }),
  passwordForgotSchema: z.object({ email }),
  passwordResetSchema: z.object({ email, code:z.string().regex(/^\d{6}$/), password }),
  farmSchema: z.object({ name:z.string().min(2).max(120), area_acres:z.coerce.number().min(0), soil_type:z.string().optional().nullable(), irrigation_type:z.string().optional().nullable(), address:z.string().optional().nullable(), lat:z.coerce.number().min(-90).max(90).optional().nullable(), lng:z.coerce.number().min(-180).max(180).optional().nullable() }),
  cropSchema: z.object({ farm_id:uuid, name:z.string().min(1).max(120), variety:z.string().optional().nullable(), sown_at:z.string().optional().nullable(), expected_harvest_at:z.string().optional().nullable(), health_status:z.enum(['good','moderate','poor']).default('good'), notes:z.string().optional().nullable(), status:z.enum(['active','completed']).default('active'), completed_at:z.string().optional().nullable() }),
  listingSchema: z.object({ title:z.string().min(2), category:z.string().min(1), description:z.string().optional().nullable(), price:z.coerce.number().min(0), unit:z.string().default('kg'), quantity:z.coerce.number().min(0), minimum_order_quantity:z.coerce.number().positive().default(1), delivery_charge:z.coerce.number().min(0).default(0), location:z.string().optional().nullable(), images:z.array(z.string()).max(8).default([]), active:z.boolean().default(true) }),
  orderCreateSchema: z.object({
    listing_id:uuid, quantity:z.coerce.number().positive(),
    shipping_name:z.string().min(2).max(120), shipping_phone:z.string().min(6).max(30),
    shipping_province:z.string().min(2).max(100), shipping_district:z.string().min(2).max(100),
    shipping_city:z.string().min(2).max(100), shipping_address:z.string().min(4).max(500),
    buyer_note:z.string().max(1000).optional().nullable(),
    idempotency_key:z.string().min(8).max(120),
  }),
  orderStatusSchema: z.object({
    status:z.enum(['pending','confirmed','processing','shipped','delivered','completed','rejected','cancelled']),
    reason:z.string().max(1000).optional().nullable(), seller_note:z.string().max(1000).optional().nullable(),
    courier:z.string().max(120).optional().nullable(), tracking_number:z.string().max(120).optional().nullable(),
  }),
  profileUpdateSchema: z.object({ name:z.string().min(2).max(80).optional(), phone:z.string().optional().nullable(), address:z.string().optional().nullable(), avatar_url:z.string().optional().nullable(), locale:z.string().optional() }),
  supportTicketSchema: z.object({ subject:z.string().min(4).max(200), body:z.string().min(4).max(4000), priority:z.enum(['low','normal','high']).default('normal') }),
  supportMessageSchema: z.object({ body:z.string().min(1).max(4000) }),
  subscribeSchema: z.object({ plan_code:z.string().min(1), cycle:z.enum(['monthly','yearly']).default('monthly') }),
  aiChatSchema: z.object({ message:z.string().min(1).max(2000), context:z.record(z.any()).optional() }),
};
