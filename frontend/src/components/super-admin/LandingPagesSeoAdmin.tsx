'use client';

import React from 'react';
import { AdvancedLandingCmsAQ } from './AdvancedLandingCmsAQ';
import { ListingGuideAdmin } from './ListingGuideAdmin';

export const LandingPagesSeoAdmin: React.FC = () => {
  return (
    <div className="space-y-6">
      <ListingGuideAdmin />
      <AdvancedLandingCmsAQ />
    </div>
  );
};
