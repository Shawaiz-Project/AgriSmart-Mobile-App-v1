from pathlib import Path
root = Path('/home/user/agrismart/mobile/app')

def write(rel, text):
    p = root / rel
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(text, encoding='utf-8')

# Dedicated auth screens
write('(public)/welcome.tsx', """import React from 'react';
import { View, Text } from 'react-native';
import { router } from 'expo-router';
import { Screen } from '@/components/ui/Screen';
import { Button } from '@/components/ui/Button';
import { useTheme } from '@/theme/ThemeProvider';
export default function Welcome(){ const { colors, spacing, radius, typography } = useTheme(); return <Screen title='AgriSmart' subtitle='Smart farming for a better tomorrow'><View style={{ backgroundColor:colors.brand.primaryLight, borderRadius:radius.xl, padding:spacing.xxl, gap:spacing.base }}><Text style={[typography.body,{ color:colors.text.primary }]}>Production Expo app for farmers, buyers, and administrators.</Text><Button label='Sign in' onPress={()=>router.push('/(public)/login')} /><Button label='Create account' variant='secondary' onPress={()=>router.push('/(public)/signup')} /></View></Screen>; }
""")
write('(public)/login.tsx', """import React, { useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Screen } from '@/components/ui/Screen';
import { Field } from '@/components/ui/Field';
import { Button } from '@/components/ui/Button';
import { useAuthStore } from '@/store/auth';
export default function Login(){ const login = useAuthStore(s=>s.login); const [email,setEmail]=useState('farmer@agrismart.app'); const [password,setPassword]=useState('Farmer@12345'); const [loading,setLoading]=useState(false); async function submit(admin=false){ try { setLoading(true); await login(email.trim(), password, admin); router.replace('/'); } catch(e:any){ Alert.alert('Login failed', e.message || 'Please try again'); } finally { setLoading(false); } } return <Screen title='Welcome back' subtitle='Sign in with your email and password'><View style={{ gap:12 }}><Field label='Email address' value={email} onChangeText={setEmail} placeholder='you@example.com' keyboardType='email-address' /><Field label='Password' value={password} onChangeText={setPassword} placeholder='Password' secureTextEntry /><Button label='Login' loading={loading} onPress={()=>submit(false)} /><Button label='Admin login' variant='secondary' disabled={loading} onPress={()=>submit(true)} /><Text onPress={()=>router.push('/(public)/forgot-password')} style={{ textAlign:'center' }}>Forgot password</Text></View></Screen>; }
""")
write('(public)/signup.tsx', """import React, { useState } from 'react';
import { Alert, View } from 'react-native';
import { router } from 'expo-router';
import { Screen } from '@/components/ui/Screen';
import { Field } from '@/components/ui/Field';
import { Button } from '@/components/ui/Button';
import { AuthApi } from '@/api/endpoints';
import { useAuthStore } from '@/store/auth';
export default function Signup(){ const setPending = useAuthStore(s=>s.setPending); const [name,setName]=useState('New Farmer'); const [email,setEmail]=useState('newfarmer@example.com'); const [password,setPassword]=useState('Farmer@12345'); const [loading,setLoading]=useState(false); async function submit(){ try { setLoading(true); await AuthApi.register(name,email,password,'farmer'); setPending(email,'register'); router.push('/(public)/verify-otp'); } catch(e:any){ Alert.alert('Registration failed', e.message || 'Please try again'); } finally { setLoading(false); } } return <Screen title='Create account' subtitle='Farmer and buyer onboarding'><View style={{ gap:12 }}><Field label='Full name' value={name} onChangeText={setName} placeholder='Name' autoCapitalize='words' /><Field label='Email address' value={email} onChangeText={setEmail} placeholder='you@example.com' keyboardType='email-address' /><Field label='Password' value={password} onChangeText={setPassword} placeholder='Password' secureTextEntry /><Button label='Send OTP' loading={loading} onPress={submit} /></View></Screen>; }
""")
write('(public)/verify-otp.tsx', """import React, { useState } from 'react';
import { Alert, View } from 'react-native';
import { router } from 'expo-router';
import { Screen } from '@/components/ui/Screen';
import { Field } from '@/components/ui/Field';
import { Button } from '@/components/ui/Button';
import { useAuthStore } from '@/store/auth';
export default function VerifyOtp(){ const { pendingEmail, pendingPurpose, completeOtp } = useAuthStore(); const [code,setCode]=useState('123456'); const [loading,setLoading]=useState(false); async function submit(){ try { setLoading(true); await completeOtp(pendingEmail, code, pendingPurpose); router.replace('/'); } catch(e:any){ Alert.alert('Verification failed', e.message || 'Please try again'); } finally { setLoading(false); } } return <Screen title='Verify OTP' subtitle={`Email: ${pendingEmail || 'enter previous step first'}`}><View style={{ gap:12 }}><Field label='6-digit code' value={code} onChangeText={setCode} placeholder='123456' keyboardType='number-pad' /><Button label='Verify & continue' loading={loading} onPress={submit} /></View></Screen>; }
""")
write('(public)/forgot-password.tsx', """import React, { useState } from 'react';
import { Alert, View } from 'react-native';
import { router } from 'expo-router';
import { Screen } from '@/components/ui/Screen';
import { Field } from '@/components/ui/Field';
import { Button } from '@/components/ui/Button';
import { AuthApi } from '@/api/endpoints';
import { useAuthStore } from '@/store/auth';
export default function ForgotPassword(){ const setPending = useAuthStore(s=>s.setPending); const [email,setEmail]=useState('farmer@agrismart.app'); const [loading,setLoading]=useState(false); async function submit(){ try { setLoading(true); await AuthApi.passwordForgot(email); setPending(email,'reset'); router.push('/(public)/reset-password'); } catch(e:any){ Alert.alert('Request failed', e.message || 'Please try again'); } finally { setLoading(false); } } return <Screen title='Forgot password' subtitle='Request a reset code'><View style={{ gap:12 }}><Field label='Email address' value={email} onChangeText={setEmail} placeholder='you@example.com' keyboardType='email-address' /><Button label='Send reset code' loading={loading} onPress={submit} /></View></Screen>; }
""")
write('(public)/reset-password.tsx', """import React, { useState } from 'react';
import { Alert, View } from 'react-native';
import { router } from 'expo-router';
import { Screen } from '@/components/ui/Screen';
import { Field } from '@/components/ui/Field';
import { Button } from '@/components/ui/Button';
import { AuthApi } from '@/api/endpoints';
import { useAuthStore } from '@/store/auth';
export default function ResetPassword(){ const { pendingEmail } = useAuthStore(); const [code,setCode]=useState('123456'); const [password,setPassword]=useState('Farmer@12345'); const [loading,setLoading]=useState(false); async function submit(){ try { setLoading(true); await AuthApi.passwordReset(pendingEmail, code, password); router.replace('/(public)/login'); } catch(e:any){ Alert.alert('Reset failed', e.message || 'Please try again'); } finally { setLoading(false); } } return <Screen title='Reset password' subtitle={`Email: ${pendingEmail || 'unknown'}`}><View style={{ gap:12 }}><Field label='Reset code' value={code} onChangeText={setCode} placeholder='123456' keyboardType='number-pad' /><Field label='New password' value={password} onChangeText={setPassword} placeholder='Password' secureTextEntry /><Button label='Update password' loading={loading} onPress={submit} /></View></Screen>; }
""")
for page, title in [('privacy','Privacy Policy'),('terms','Terms of Service'),('contact','Contact')]:
    write(f'(public)/{page}.tsx', f"import React from 'react';\nimport {{ PlaceholderScreen }} from '@/components/ui/PlaceholderScreen';\nexport default function ScreenPage(){{ return <PlaceholderScreen title='{title}' subtitle='Static legal/help content placeholder.' bullets={{{{['Replace with final copy from CMS or markdown source']}}}} />; }}\n")
# Tab layouts
write('(app)/(tabs)/_layout.tsx', """import React from 'react';
import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
export default function TabsLayout(){ return <Tabs screenOptions={{ headerShown:false }}><Tabs.Screen name='index' options={{ title:'Home', tabBarIcon:({color,size})=><Ionicons name='home-outline' color={color} size={size} /> }} /><Tabs.Screen name='farms' options={{ title:'Farms', tabBarIcon:({color,size})=><Ionicons name='leaf-outline' color={color} size={size} /> }} /><Tabs.Screen name='scan' options={{ title:'Scan', tabBarIcon:({color,size})=><Ionicons name='scan-outline' color={color} size={size} /> }} /><Tabs.Screen name='market' options={{ title:'Market', tabBarIcon:({color,size})=><Ionicons name='cart-outline' color={color} size={size} /> }} /><Tabs.Screen name='more' options={{ title:'More', tabBarIcon:({color,size})=><Ionicons name='grid-outline' color={color} size={size} /> }} /></Tabs>; }
""")
write('(admin)/(tabs)/_layout.tsx', """import React from 'react';
import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
export default function AdminTabs(){ return <Tabs screenOptions={{ headerShown:false }}><Tabs.Screen name='index' options={{ title:'Dashboard', tabBarIcon:({color,size})=><Ionicons name='stats-chart-outline' color={color} size={size} /> }} /><Tabs.Screen name='users' options={{ title:'Users', tabBarIcon:({color,size})=><Ionicons name='people-outline' color={color} size={size} /> }} /><Tabs.Screen name='marketplace' options={{ title:'Market', tabBarIcon:({color,size})=><Ionicons name='storefront-outline' color={color} size={size} /> }} /><Tabs.Screen name='orders' options={{ title:'Orders', tabBarIcon:({color,size})=><Ionicons name='cube-outline' color={color} size={size} /> }} /><Tabs.Screen name='more' options={{ title:'More', tabBarIcon:({color,size})=><Ionicons name='menu-outline' color={color} size={size} /> }} /></Tabs>; }
""")
# Generic route templates
app_routes = {
 '(app)/(tabs)/index.tsx': ('Dashboard', 'Farmer / buyer overview', ['Weather snapshot','Crop health summary','Recent orders','Unread notifications']),
 '(app)/(tabs)/farms.tsx': ('My Farms', 'Manage farms and field locations', ['Create farms','Inspect acreage and location','Open crop lists'], '/(app)/farms/new', 'Add farm'),
 '(app)/(tabs)/scan.tsx': ('Disease Scanner', 'Capture crop images and analyze possible disease', ['Camera and gallery input','Image compression','AI analysis flow'], '/(app)/scan/capture', 'Open scanner'),
 '(app)/(tabs)/market.tsx': ('Marketplace', 'Browse listings and market prices', ['Marketplace listings','AMIS prices','My listings'], '/(app)/marketplace', 'Open marketplace'),
 '(app)/(tabs)/more.tsx': ('More', 'Secondary tools and settings', ['Orders','Notifications','AI advisor','Profile','Subscription','Help'], '/(app)/profile', 'Open profile'),
 '(app)/farms/new.tsx': ('Add Farm', 'Create a new farm record', ['Farm name','Area in acres','Location on map']),
 '(app)/farms/[farmId]/index.tsx': ('Farm Details', 'Farm overview, crops, and location', ['Crop list','Area and irrigation','Edit action']),
 '(app)/farms/[farmId]/edit.tsx': ('Edit Farm', 'Update farm metadata and coordinates', ['Editable fields','Unsaved changes guard']),
 '(app)/crops/index.tsx': ('My Crops', 'Manage crop records and health', ['Filter by farm','Health badges','Add / edit crops'], '/(app)/crops/new', 'Add crop'),
 '(app)/crops/new.tsx': ('Add Crop', 'Create a crop record', ['Farm picker','Variety','Dates','Health status']),
 '(app)/crops/[cropId]/index.tsx': ('Crop Details', 'Detailed crop view', ['Overview','Health','Activity']),
 '(app)/crops/[cropId]/edit.tsx': ('Edit Crop', 'Update crop metadata', ['Farm transfer','Notes','Expected harvest']),
 '(app)/scan/capture.tsx': ('Scan Crop', 'Capture or pick a crop photo', ['Camera permission','Gallery fallback','Flash toggle']),
 '(app)/scan/preview.tsx': ('Preview Scan', 'Review image before upload', ['Retake','Continue to analysis']),
 '(app)/scan/result.tsx': ('Scan Result', 'AI-generated diagnosis', ['Disease name','Confidence','Treatment','Prevention']),
 '(app)/scan/history.tsx': ('Scan History', 'Recent local and server scans', ['Persisted result list','Open a past report']),
 '(app)/weather/index.tsx': ('Weather', 'Current conditions and 5-day forecast', ['Current location or city','Hourly strip','Offline cache']),
 '(app)/prices/index.tsx': ('AMIS Prices', 'Latest commodity prices', ['Search by commodity','Market and city filters']),
 '(app)/prices/trends.tsx': ('Price Trends', 'Commodity price charting view', ['Historical average price series']),
 '(app)/marketplace/index.tsx': ('Marketplace', 'Active listings across sellers', ['Search','Category filters','Price filters']),
 '(app)/marketplace/[listingId].tsx': ('Listing Details', 'Marketplace listing drill-down', ['Image gallery','Seller','Quantity selector','Place order']),
 '(app)/marketplace/create.tsx': ('Create Listing', 'Post a marketplace listing', ['Up to eight images','Price per unit','Quantity']),
 '(app)/marketplace/mine.tsx': ('My Listings', 'Your active and inactive listings', ['Edit listing','Deactivate listing']),
 '(app)/marketplace/[listingId]/edit.tsx': ('Edit Listing', 'Modify an existing listing', ['Toggle active state','Adjust price and stock']),
 '(app)/orders/index.tsx': ('Orders', 'Buyer and seller order management', ['Pending','Confirmed','Delivered','Cancelled']),
 '(app)/orders/[orderId].tsx': ('Order Details', 'View order metadata and status', ['Party details','Shipment state','Timeline']),
 '(app)/notifications/index.tsx': ('Notifications', 'Alerts, order updates, and weather notices', ['Unread count','Mark all read']),
 '(app)/ai/index.tsx': ('AI Tools', 'Advisor and crop tools', ['Yield prediction','Crop recommendation','Rotation planner']),
 '(app)/analytics/index.tsx': ('Analytics', 'Simple farmer-facing analytics', ['Production trends','Basic cards']),
 '(app)/profile/index.tsx': ('Profile', 'Personal information and account actions', ['Edit profile','Logout']),
 '(app)/profile/edit.tsx': ('Edit Profile', 'Update user info', ['Name','Phone','Address','Avatar URL']),
 '(app)/settings/index.tsx': ('Settings', 'Language, theme, notifications, and privacy', ['English v1','Urdu/RTL scaffolding ready']),
 '(app)/settings/language.tsx': ('Language', 'Language selection scaffold', ['English now','Urdu/RTL later']),
 '(app)/settings/notifications.tsx': ('Notifications Settings', 'Push permissions and preferences', ['Expo push token registration']),
 '(app)/subscription/index.tsx': ('Subscription', 'Free vs Premium plans', ['Plan cards','Upgrade action']),
 '(app)/help/index.tsx': ('Help & Support', 'FAQs, contact, and tickets', ['Open support ticket','FAQ links'])
}
admin_routes = {
 '(admin)/(tabs)/index.tsx': ('Admin Dashboard','Platform overview',['User totals','Order status counts','Open tickets']),
 '(admin)/(tabs)/users.tsx': ('Users','Search and manage users',['Role changes','Inspect user details'], '/(admin)/users/[userId]','Open user detail'),
 '(admin)/(tabs)/marketplace.tsx': ('Listing Moderation','Moderate marketplace content',['Deactivate listings','Inspect sellers']),
 '(admin)/(tabs)/orders.tsx': ('Orders','Review and update order status',['Order detail and status updates']),
 '(admin)/(tabs)/more.tsx': ('Admin More','Secondary admin modules',['Support','Analytics','Reports','Settings']),
 '(admin)/users/[userId].tsx': ('User Detail','Role, identity, and account metadata',['Promote/demote roles']),
 '(admin)/farms/index.tsx': ('Farms','All farm records',['Owner information','Farm audits']),
 '(admin)/farms/[farmId].tsx': ('Farm Detail','Admin farm inspection',['Map, crops, owner']),
 '(admin)/crops/index.tsx': ('Crops','All crop records',['Health monitoring','Owner lookup']),
 '(admin)/crops/[cropId].tsx': ('Crop Detail','Admin crop inspection',['Health and history']),
 '(admin)/market-prices/index.tsx': ('Market Prices','Price catalog and AMIS sync',['Manual sync trigger','Price tables']),
 '(admin)/market-prices/sync-logs.tsx': ('Sync Logs','AMIS sync history',['Rows upserted','Status and timestamps']),
 '(admin)/disease-reports/index.tsx': ('Disease Reports','Recent AI crop scan reports',['Crop issues across users']),
 '(admin)/notifications/index.tsx': ('Admin Notifications','Broadcast announcements',['Target by role']),
 '(admin)/subscriptions/index.tsx': ('Subscriptions','Track active plans',['Free vs premium breakdown']),
 '(admin)/payments/index.tsx': ('Payments','Revenue / billing placeholder',['Integrate real payment provider later']),
 '(admin)/support/index.tsx': ('Support Tickets','Support queue',['Open / pending / resolved']),
 '(admin)/support/[ticketId].tsx': ('Ticket Detail','Conversation and assignment',['Respond and resolve']),
 '(admin)/analytics/index.tsx': ('Analytics','Operational metrics',['Daily signups','Order GMV']),
 '(admin)/reports/index.tsx': ('Reports','Report center scaffold',['Export future reports']),
 '(admin)/audit-logs/index.tsx': ('Audit Logs','Security and admin audit trail',['Actor, action, entity']),
 '(admin)/settings/index.tsx': ('Settings','Platform configuration',['Maintenance flag','Minimum mobile build']),
 '(admin)/security/index.tsx': ('Security','Policy overview',['Password length','OTP TTL']),
 '(admin)/ai-models/index.tsx': ('AI Models','Provider/model registry',['Mock / provider-ready status']),
 '(admin)/cms/index.tsx': ('CMS','Content management scaffold',['Static page management']),
 '(admin)/super-admin/index.tsx': ('Super Admin','Role and governance tools',['Administrative role list'])
}
modals = {
 'modal/filters.tsx': ('Filters','Filter modal',['Price, category, and location filters']),
 'modal/city-picker.tsx': ('City Picker','Choose a city',['City search list']),
 'modal/crop-picker.tsx': ('Crop Picker','Choose a crop',['Select crop for scan or listing']),
 'modal/image-viewer.tsx': ('Image Viewer','Image preview modal',['Fullscreen asset display']),
 'modal/confirm.tsx': ('Confirm','Confirmation modal',['Danger / safe confirm actions']),
 'modal/sync-details.tsx': ('Sync Details','Offline queue status',['Queued mutations and retry state'])
}

def placeholder(title, subtitle, bullets, cta=None, label=None):
    bullets_js = '[' + ', '.join(repr(b) for b in bullets) + ']'
    cta_js = f" ctaHref='{cta}' ctaLabel='{label}'" if cta and label else ''
    return f"import React from 'react';\nimport {{ PlaceholderScreen }} from '@/components/ui/PlaceholderScreen';\nexport default function ScreenPage(){{ return <PlaceholderScreen title='{title}' subtitle='{subtitle}' bullets={{{bullets_js}}}{cta_js} />; }}\n"

for rel, cfg in app_routes.items():
    title, subtitle, bullets, *cta = cfg
    write(rel, placeholder(title, subtitle, bullets, cta[0] if len(cta)>0 else None, cta[1] if len(cta)>1 else None))
for rel, cfg in admin_routes.items():
    title, subtitle, bullets, *cta = cfg
    write(rel, placeholder(title, subtitle, bullets, cta[0] if len(cta)>0 else None, cta[1] if len(cta)>1 else None))
for rel, cfg in modals.items():
    title, subtitle, bullets = cfg
    write(rel, placeholder(title, subtitle, bullets))
