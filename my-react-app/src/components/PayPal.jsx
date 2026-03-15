import React, { useEffect, useState } from "react";
import { CLIENT_ID } from "../utils/constants";
import { postAPI } from "../utils/CallApi";

const PAYPAL_CLIENT_ID = CLIENT_ID

const PayPal = ({ totalAmount, description = "Description", id, onClose }) => {
    const [sdkReady, setSdkReady] = useState(false);
    // console.log("total:", totalAmount);
    
    useEffect(() => {
    const addPayPalScript = () => {
        if (window.paypal) {
        setSdkReady(true);
        return;
        }

        const script = document.createElement("script");
        script.src = `https://www.paypal.com/sdk/js?client-id=${PAYPAL_CLIENT_ID}&currency=USD`;
        script.onload = () => setSdkReady(true);
        document.body.appendChild(script);
    };

    addPayPalScript();
    }, []);

    useEffect(() => {
    if (sdkReady) {
        window.paypal.Buttons({
        createOrder: (data, actions) => {
            return actions.order.create({
            purchase_units: [
                {
                amount: { value: totalAmount },
                description,
                },
            ],
            application_context: {
                shipping_preference: "GET_FROM_FILE",
            },
            });
        },
        onApprove: async (data, actions) => {
            const details = await actions.order.capture();
            console.log("Payment successful:", details);
            await postAPI('/checkout', { user_id: id });
            alert("Payment successful");
            onClose?.(); 
        },
        onError: (err) => {
            console.error("PayPal error:", err);
        },
        }).render("#paypal-button-container");
    }
    }, [sdkReady]);

    return (
    <div className="paypal-wrapper">
        <div id="paypal-button-container" />
        {/* <button onClick={onClose} className="btn cancel-btn">Cancel</button> */}
    </div>
    );
};

export default PayPal;
