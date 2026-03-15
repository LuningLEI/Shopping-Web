import { createContext, useState } from 'react';
import { useEffect } from 'react';
export const Context = createContext();

export const ContextProvider = ({ children }) => {
    const [user, setUser] = useState(() => {
        const storedUser = localStorage.getItem('user');
        return storedUser ? JSON.parse(storedUser) : null;
      });
    
      const [cartSum, setCartSum] = useState(() => {
        const storedCart = localStorage.getItem('cartSum');
        return storedCart ? JSON.parse(storedCart) : 0;
      });
    
      useEffect(() => {
        if (user) {
          localStorage.setItem('user', JSON.stringify(user));
        } else {
          localStorage.removeItem('user');
        }
      }, [user]);
    
      useEffect(() => {
        localStorage.setItem('cartSum', JSON.stringify(cartSum));
      }, [cartSum]);
    return (
    <Context.Provider value={
        { user, setUser, cartSum, setCartSum }}>
        {children}
    </Context.Provider>
    );
};
