import { BrowserRouter, Routes, Route } from "react-router-dom";
import {
  HomePage,
  NavBar,
  Checkout,
  SearchResults,
  ProductPage,
  Login,
  Register,
  BestSeller,
  Recommendations,
  ForgotPassword,
  BrowsingHistory,
  Account
} from "./components";
import { ContextProvider } from "./components/Context";
const App = () => {

  return (
    <BrowserRouter>
      <ContextProvider>
        <NavBar />
          <Routes>
            <Route exact path="/" element={<HomePage />} />
            <Route path="/search" element={<SearchResults />} />
            <Route path="/product/:id" element={<ProductPage />} />
            <Route path="/checkout" element={<Checkout  />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/bestSellers" element={<BestSeller />} />
            <Route path="/recommendations" element={<Recommendations />} />
            <Route path="/forgot_password" element={<ForgotPassword />} />
            <Route path="/history" element={<BrowsingHistory />} />
            <Route path="/account" element={<Account />} />
          </Routes>

      </ContextProvider>
    </BrowserRouter>  
  );
};

export default App;
