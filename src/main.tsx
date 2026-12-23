import { Component, lazy, StrictMode, Suspense, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, HashRouter, Route, Routes } from 'react-router-dom'
import './index.css'
import { ShopProvider } from './lib/store'
import Layout from './components/Layout'
import { Toast } from './components/ui'
import Home from './pages/Home'
import NotFound from './pages/NotFound'

const Shop = lazy(() => import('./pages/Shop'))
const Product = lazy(() => import('./pages/Product'))
const Checkout = lazy(() => import('./pages/Checkout'))
const OrderPlaced = lazy(() => import('./pages/OrderPlaced'))
const Help = lazy(() => import('./pages/Help'))
const Admin = lazy(() => import('./admin/Admin'))
const Router = import.meta.env.VITE_HASH_ROUTER ? HashRouter : BrowserRouter

class Boundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  render() {
    if (!this.state.failed) return this.props.children
    return <div className="wrap py-28 text-center" role="alert"><h1 className="text-3xl">This page stopped working</h1><p className="mt-3 text-mute">Your cart is safe. Load the page again to carry on.</p><button className="btn btn-ink mt-6" onClick={() => location.reload()}>Load again</button></div>
  }
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Boundary>
      <Router>
        <ShopProvider>
          <Suspense fallback={<div className="min-h-dvh" aria-busy="true" />}>
            <Routes>
              <Route path="/admin/*" element={<Admin />} />
              <Route element={<Layout />}>
                <Route index element={<Home />} />
                <Route path="shop/:category?" element={<Shop />} />
                <Route path="product/:slug" element={<Product />} />
                <Route path="checkout" element={<Checkout />} />
                <Route path="order" element={<OrderPlaced />} />
                <Route path="help" element={<Help />} />
                <Route path="*" element={<NotFound />} />
              </Route>
            </Routes>
          </Suspense>
          <Toast />
        </ShopProvider>
      </Router>
    </Boundary>
  </StrictMode>,
)
