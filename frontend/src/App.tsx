import { QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter } from 'react-router-dom';
import { I18nextProvider } from 'react-i18next';
import { queryClient } from '@/lib/queryClient';
import i18n from '@/lib/i18n';
import { Toaster } from '@/components/ui/toaster';
import Router from './Router';
import './index.css';

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <I18nextProvider i18n={i18n}>
        <BrowserRouter>
          <Router />
          <Toaster />
        </BrowserRouter>
      </I18nextProvider>
    </QueryClientProvider>
  );
}

export default App;
