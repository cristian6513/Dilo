import React, { useState } from 'react';

export default function TiltCard({ children, className = '', ...props }) {
    const [rotation, setRotation] = useState({ x: 0, y: 0 });
    const [isActive, setIsActive] = useState(false);

    const handleMouseMove = (e) => {
        const card = e.currentTarget;
        const box = card.getBoundingClientRect();
        const x = e.clientX - box.left;
        const y = e.clientY - box.top;
        const centerX = box.width / 2;
        const centerY = box.height / 2;
        const rotateX = ((y - centerY) / centerY) * 10; // Max rotation deg
        const rotateY = ((centerX - x) / centerX) * 10;

        setRotation({ x: rotateX, y: rotateY });
    };

    const handleMouseEnter = (e) => {
        setIsActive(true);
        if (props.onMouseEnter) props.onMouseEnter(e);
    };

    const handleMouseLeave = (e) => {
        setIsActive(false);
        setRotation({ x: 0, y: 0 });
        if (props.onMouseLeave) props.onMouseLeave(e);
    };

    const handleMouseMoveInternal = (e) => {
        handleMouseMove(e);
        if (props.onMouseMove) props.onMouseMove(e);
    };

    return (
        <div
            role="article"
            className={`transition-all duration-200 ease-out ${className}`}
            onMouseMove={handleMouseMoveInternal}
            onMouseEnter={handleMouseEnter}
            onMouseLeave={handleMouseLeave}
            style={{
                transform: isActive
                    ? `perspective(1000px) rotateX(${rotation.x}deg) rotateY(${rotation.y}deg) scale(1.02)`
                    : 'perspective(1000px) rotateX(0deg) rotateY(0deg) scale(1)',
                zIndex: isActive ? 50 : 1,
            }}
            {...props}
        >
            {children}
        </div>
    );
}
