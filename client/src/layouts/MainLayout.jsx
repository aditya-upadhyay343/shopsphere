import React from 'react';
import { Outlet } from 'react-router-dom';
import Header from '../components/layout/Header';
import CategoryNav from '../components/layout/CategoryNav';
import Footer from '../components/layout/Footer';

const MainLayout = () => {
  return (
    <div className="flex flex-col min-h-screen">
      <Header />
      <CategoryNav />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
};

export default MainLayout;
