import { Carousel, HomePageCard, CarouselCategory, CarouselProduct } from "./";
import ProductRecommendation from "./ProductRecommendation";

const HomePage = ({user}) => {
  return (
    <div className="bg-ac-background">
      <div className="w-full max-w-screen-2xl mx-auto">
        <div className="h-[30px] bg-white">  </div>
        {/* <Carousel />
        <div className="grid grid-cols-3 xl:grid-cols-4 -mt-80">
          <HomePageCard
            title={"We have a surprise for you"}
            img={"../images/home_grid_1.jpg"}
            link={"See terms and conditions"}
          />

          <div className="m-3 pt-8">
            <img
              className="xl:hidden"
              src={"../images/banner_image_2.jpg"}
              alt="Banner 2"
            />
          </div>
        </div> */}
        
        <CarouselProduct user={user}/>      
        <div className="my-8 sm:my-12" />
        <ProductRecommendation user={user}/>
        <div className="my-8 sm:my-12" />
        <CarouselCategory user={user}/>
        {/* <div className="h-[200px]">
          <img
            className="h-[100%] m-auto"
            src={"../images/banner_image.jpg"}
            alt="Banner 1"
          />
        </div> */}
        

      </div>
      <div className="bg-gray-700 text-white text-center py-4">
        <button
          onClick={() => window.scrollTo({ top: 0, behavior: "instant" })}
          className="text-sm font-semibold"
        >
          Back to top
        </button>
      </div>
    </div>
  );
};

export default HomePage;