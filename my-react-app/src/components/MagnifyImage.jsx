// MagnifyImage.js
import React, { useRef, useState } from "react";
import styled from "styled-components";

const Container = styled.div`
  position: relative;
  overflow: hidden;
  display: block;
  border-radius: 8px;
`;

const Image = styled.img.attrs((props) => ({
  src: props.source,
}))`
  width: 100%;
  height: auto;
  object-fit: contain;
`;

const Target = styled(Image)`
  position: absolute;
  transform: scale(2); 
  transform-origin: top left;
  left: ${(props) => props.offset.left}px;
  top: ${(props) => props.offset.top}px;
  opacity: ${(props) => props.opacity};
  pointer-events: none;
`;

const MagnifyImage = ({ lowResSrc, highResSrc }) => {
  const sourceRef = useRef(null);
  const targetRef = useRef(null);
  const containerRef = useRef(null);
  const [opacity, setOpacity] = useState(0);
  const [offset, setOffset] = useState({ left: 0, top: 0 });

  const handleMouseEnter = () => setOpacity(1);
  const handleMouseLeave = () => setOpacity(0);

  const handleMouseMove = (e) => {
    const targetRect = targetRef.current.getBoundingClientRect();
    const sourceRect = sourceRef.current.getBoundingClientRect();

    // const xRatio = (targetRect.width - sourceRect.width) / sourceRect.width;
    // const yRatio = (targetRect.height - sourceRect.height) / sourceRect.height;
    const xRatio = (targetRect.width - sourceRect.width) / sourceRect.width;
    const yRatio = (targetRect.height - sourceRect.height) / sourceRect.height;
    
    const left = Math.max(Math.min(e.pageX - sourceRect.left, sourceRect.width), 0);
    const top = Math.max(Math.min(e.pageY - sourceRect.top, sourceRect.height), 0);

    setOffset({
      left: -left * xRatio,
      top: -top * yRatio,
    });
  };

  return (
    <Container
      ref={containerRef}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onMouseMove={handleMouseMove}
    >
      <Image ref={sourceRef} source={lowResSrc} alt="main" />
      <Target ref={targetRef} source={highResSrc} opacity={opacity} offset={offset} alt="zoomed" />
    </Container>
  );
};

export default MagnifyImage;
