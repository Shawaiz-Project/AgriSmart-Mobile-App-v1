import React from 'react';
import { LegalDocument } from '@/components/legal/LegalDocument';

const sections = [
  { title: '1. Using AgriSmart', paragraphs: ['AgriSmart provides farm-management tools, marketplace features, AMIS market-price information, subscriptions, and crop-assistance services. By creating an account or using the app, you agree to use these services lawfully and in accordance with these Terms.'] },
  { title: '2. Your account', paragraphs: ['Keep your login credentials secure and provide accurate account information. You are responsible for activity performed through your account. Tell us promptly if you believe someone has accessed your account without permission.'] },
  { title: '3. Marketplace listings and orders', paragraphs: ['Sellers must publish accurate product descriptions, prices, quantities, images, and availability. Buyers and sellers are responsible for their agreements, delivery arrangements, and compliance with applicable law. AgriSmart may moderate, remove, or suspend listings that are misleading, unsafe, unlawful, or violate these Terms.'] },
  { title: '4. Prices, weather, and crop information', paragraphs: ['AMIS prices, weather data, AI-assisted results, and other information are provided for general decision support. They may be delayed, incomplete, or inaccurate. You remain responsible for verifying information and obtaining professional advice before making agricultural, financial, or trading decisions.'] },
  { title: '5. Paid plans and payments', paragraphs: ['Paid access begins only after AgriSmart approves a submitted payment proof. Plan features, limits, discounts, renewal dates, and payment instructions shown in the app form part of your subscription. We may reject invalid, incomplete, duplicate, or suspicious payment proofs.'] },
  { title: '6. Suspension and changes', paragraphs: ['We may suspend or terminate access where necessary to protect users, prevent abuse, enforce these Terms, or comply with law. We may update these Terms when services change; continued use after an update means you accept the revised Terms.'] },
];

export default function TermsPage() { return <LegalDocument title="Terms of Service" intro="Please read these Terms before using AgriSmart. They explain the rules for our services and marketplace." sections={sections} />; }
