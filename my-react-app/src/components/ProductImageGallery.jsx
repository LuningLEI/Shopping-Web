import React from "react";
import { Box, Paper } from "@mui/material";
import { Swiper, SwiperSlide } from "swiper/react";
import { Navigation, Thumbs } from "swiper/modules";
import "swiper/css";
import "swiper/css/navigation";
import "swiper/css/thumbs";
import MagnifyImage from "./MagnifyImage";
import { useState } from "react";

const ProductImageGallery = ({ images, high_r }) => {
  const [thumbsSwiper, setThumbsSwiper] = useState(null);

  return (
    <Box>
      <Paper elevation={3} sx={{ p: 2 }}>
        {high_r && high_r.length > 0 && (
          <Swiper
            modules={[Navigation, Thumbs]}
            spaceBetween={10}
            navigation
            thumbs={{ swiper: thumbsSwiper }}
            className="product-main-slider"
          >
            {high_r.map((img, index) => (
              <SwiperSlide key={index}>
                {/* <img
                  src={img}
                  alt={`Product ${index}`}
                  style={{
                    width: "100%",
                    height: "auto",
                    borderRadius: 8,
                    objectFit: "contain",
                  }}
                /> */}
                <MagnifyImage lowResSrc={img} highResSrc={img} />
              </SwiperSlide>
            ))}
          </Swiper>
        )}

        <Swiper
          modules={[Thumbs]}
          onSwiper={setThumbsSwiper}
          spaceBetween={10}
          slidesPerView={4}
          watchSlidesProgress
          className="product-thumb-slider mt-4"
        >
          {images.map((img, index) => (
            <SwiperSlide key={index}>
              <img
                src={img.base64}
                alt={`Thumbnail ${index}`}
                style={{
                  height: 80,
                  borderRadius: 6,
                  objectFit: "cover",
                  border: "1px solid #ddd",
                  cursor: "pointer",
                }}
              />
            </SwiperSlide>
          ))}
        </Swiper>
      </Paper>
    </Box>
  );
};

export default ProductImageGallery;
