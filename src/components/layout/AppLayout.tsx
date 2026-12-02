import React from 'react';
import { Outlet } from 'react-router-dom';
import { RoundedNav } from '../navigation/RoundedNav';
import { Header } from './Header';

export const AppLayout: React.FC = () => {
  return (
    <div className="min-h-screen bg-[#F7F9FC] flex flex-col text-[#172B4D] overflow-x-clip">
      {/* Top Header */}
      <Header />

      {/* Horizontal Rounded Navigation */}
      <RoundedNav />

      {/* Main Content Container */}
      <main className="flex-1 w-full max-w-[1600px] mx-auto px-4 sm:px-7 xl:px-9 py-5 lg:py-6">
        <Outlet />
      </main>
    </div>
  );
};
