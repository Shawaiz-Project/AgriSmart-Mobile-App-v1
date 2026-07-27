import React from 'react';
import { LegalDocument } from '@/components/legal/LegalDocument';

const sections = [
  { title: '1. Information we collect', paragraphs: ['We collect information you provide, including your name, email address, phone number, farm details, listings, orders, payment-proof details, support messages, and profile image. We may also process approximate location when you allow it, along with device and usage information needed to operate the app.'] },
  { title: '2. How we use information', paragraphs: ['We use your information to authenticate your account, operate farm and marketplace features, process subscriptions, provide AMIS and weather data, prevent fraud and abuse, respond to support requests, and improve AgriSmart.'] },
  { title: '3. Marketplace visibility', paragraphs: ['Information included in an active marketplace listing—such as product details, price, location, seller name, and listing images—may be visible to other AgriSmart users. Do not include private information in public listings or buyer/seller notes.'] },
  { title: '4. Sharing and service providers', paragraphs: ['We do not sell personal information. We may share limited information with providers that help host the service, process notifications, provide weather or AI features, or comply with legal obligations. We share information when required by law or to protect users and the platform.'] },
  { title: '5. Security and retention', paragraphs: ['We use reasonable technical and organizational safeguards, but no online service can guarantee absolute security. We retain information only for as long as needed to provide services, meet legal obligations, resolve disputes, and enforce agreements.'] },
  { title: '6. Your choices', paragraphs: ['You can update your profile information in the app. You may request account-related help or ask questions about your information by contacting support. Some records may need to be retained for security, audit, payment, or legal purposes.'] },
];

export default function PrivacyPage() { return <LegalDocument title="Privacy Policy" intro="This Policy explains what information AgriSmart handles, why we use it, and the choices available to you." sections={sections} />; }
