import React from 'react';
import { Sidebar } from './Sidebar';
import { TopBar } from './TopBar';
import { ToastContainer } from '../ui/ToastContainer';

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  return (
    <div className="min-h-screen bg-canvas text-ink">
      <Sidebar />
      <div className="flex min-h-screen flex-col lg:ps-[248px]">
        <TopBar />
        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6 lg:px-7">
          {children}
        </main>
      </div>
      <ToastContainer />
    </div>
  );
};
