F1GENZ.Index = {
	init: function(){
		if($(".Home-Product-Slider-B .product-item").length > 0) {
			F1GENZ.Helper.productSlider('.Home-Product-Slider-B',5,4,3,2,{infinite : true});
		}

		F1GENZ.Helper.productSlider('.Home-Banner-Slider',1,1,1,1,{infinite : true});

		if($(".Home-Product-Slider .product-item").length > 0) {
			F1GENZ.Helper.productSlider('.Home-Product-Slider',2,2,2,1,{infinite : true});
		}

		F1GENZ.Helper.productSlider('.Home-Product-F .Home-Product-Container',3,3,2,1,{infinite : true});

		if($(".home-fSale .home-fSale-body .home-fSale-body-data .product-item").length > 0) {
			F1GENZ.Helper.productSlider('.home-fSale .home-fSale-body .home-fSale-body-data', 4, 3, 2, 1, { autoplay: true, infinite: false }); 
		}

		if($(document).width() < 767){
			F1GENZ.Helper.productSlider('.Home-Final-Container-Wrapper', 2, 2, 2, 1,{infinite : true})
		}
	}
}
window.noPS && F1GENZ.Index.init();