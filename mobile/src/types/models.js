/**
 * Shared domain constants and JSDoc model definitions.
 *
 * This project uses JavaScript/JSX. These declarations provide editor hints
 * without requiring TypeScript at runtime or during the Expo build.
 */

export const USER_ROLES = Object.freeze([
  'farmer',
  'buyer',
  'admin',
  'super_admin',
  'moderator',
  'support',
  'analyst',
]);

export const ORDER_STATUSES = Object.freeze([
  'pending',
  'confirmed',
  'shipped',
  'delivered',
  'cancelled',
]);

export const CROP_HEALTH_STATUSES = Object.freeze([
  'good',
  'moderate',
  'poor',
]);

/** @typedef {'farmer'|'buyer'|'admin'|'super_admin'|'moderator'|'support'|'analyst'} Role */
/** @typedef {{id:string,name:string,email:string,role:Role,phone?:string|null,address?:string|null,avatar_url?:string|null,locale?:string,email_verified?:boolean,created_at:string}} User */
/** @typedef {{id:string,user_id:string,name:string,area_acres:number,soil_type?:string|null,irrigation_type?:string|null,address?:string|null,lat?:number|null,lng?:number|null,crop_count?:number,created_at:string,updated_at?:string,_synced?:boolean}} Farm */
/** @typedef {{id:string,farm_id:string,user_id:string,name:string,variety?:string|null,sown_at?:string|null,expected_harvest_at?:string|null,health_status:'good'|'moderate'|'poor',notes?:string|null,farm_name?:string,created_at:string,updated_at?:string,_synced?:boolean}} Crop */
/** @typedef {{id:string,seller_id:string,seller_name?:string,title:string,category:string,description?:string|null,price:number,unit:string,quantity:number,location?:string|null,images:string[],active:boolean,created_at:string}} Listing */
/** @typedef {{id:string,buyer_id:string,seller_id:string,listing_id:string,listing_title?:string,buyer_name?:string,seller_name?:string,quantity:number,unit_price:number,total:number,status:'pending'|'confirmed'|'shipped'|'delivered'|'cancelled',shipping_address:string,notes?:string|null,created_at:string}} Order */
/** @typedef {{id:string,user_id:string,type:string,title:string,body?:string|null,data:Record<string,unknown>,read:boolean,created_at:string}} NotificationItem */
/** @typedef {{id:string,commodity:string,variety?:string,market?:string,city?:string,price_min?:number,price_max?:number,price_modal?:number,unit:string,price_date:string,source:string}} MarketPrice */
/** @typedef {{id?:string,image_url:string,disease:string,confidence:number,severity:string,symptoms:string[],treatment:string[],prevention:string[],organic_recommendations?:string[],chemical_recommendations?:string[],created_at?:string}} ScanResult */
/** @typedef {{location:string,temp_c:number,condition:string,humidity:number,wind_kph:number,pressure_hpa:number,sunrise:string,sunset:string,hourly:Array<{hour:number,temp_c:number}>,daily:Array<{day:string,high_c:number,low_c:number,condition:string}>,updated_at:string}} WeatherData */
