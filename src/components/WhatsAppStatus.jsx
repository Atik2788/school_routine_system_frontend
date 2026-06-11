import React, { useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { QRCodeSVG } from 'qrcode.react'; // npm install qrcode.react

const socket = io('http://localhost:5000');

const WhatsAppStatus = () => {
    const [qr, setQr] = useState('');
    const [status, setStatus] = useState('Disconnected');

    useEffect(() => {
        socket.on('whatsapp-qr', (qrCode) => {
            setQr(qrCode);
            setStatus('Waiting for Scan...');
        });

        socket.on('whatsapp-status', (data) => {
            if (data.connected) {
                setStatus('Connected ✅');
                setQr(''); // স্ক্যান হয়ে গেলে কিউআর কোড সরিয়ে ফেলবে
            }
        });

        return () => socket.off();
    }, []);

    return (
        <div style={{ padding: '20px', border: '1px solid #ddd', margin: '10px' }}>
            <h3>WhatsApp Status: {status}</h3>
            {qr && (
                <div>
                    <p>Scan this QR to connect:</p>
                    <QRCodeSVG value={qr} size={200} />
                </div>
            )}
        </div>
    );
};

export default WhatsAppStatus;