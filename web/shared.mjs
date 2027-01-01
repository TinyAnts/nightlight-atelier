export const collection={
 noir:['The Golden Moth','Baroque oil','A 17th-century Baroque oil study against folds of oxblood velvet. A tiny golden moth catches my pet’s attention. Warm amber light picks out individual hairs and eyes. Deep plum shadows and luminous glazes.'],
 dune:['Salt Air','Coastal watercolor','A loose plein air watercolor on cold press paper. Show my pet in the breeze beside a dune path, with sailboats, blue surf and ochre grasses. Leave patches of paper for the highlights.'],
 silk:['Gilded Lilies','Art Nouveau','A French Art Nouveau lithograph with flowing chocolate keylines, a gold leaf disc behind my pet and twisting lilies on a muted sage and teal background.'],
 palm:['Hibiscus Court','Botanical gouache','A sunlit botanical gouache on ivory paper, with celadon palms, scarlet hibiscus and a tiled Malaysian courtyard. Give my pet a lively, open expression.'],
 river:['Lantern River','Impressionist oil','A vivid nocturne of my pet on a riverside ledge in Melaka. Cobalt impasto, a glowing paper lantern, gold reflections in the dark river, tiny shophouse windows and a slender moon.'],
 moor:['The Lookout','Landscape oil','An early 19th-century British oil portrait of my pet in profile against purple heather, blue hills and peach evening clouds. Show the light catching the edge of the fur.'],
 orchid:['Rosewater','Rococo oil','A soft French Rococo oil painting of my pet on pale blue silk, blush roses, ribbons on the cushion, a distant French garden and a glow of warm sunlight.'],
 ink:['The Plum Tree','Ink wash','A traditional ink wash study on warm ivory paper. Focus on the expression of my pet using fine dry brushwork and broad washes. A branch of coral plum blossom frames the upper right.'],
 spring:['Maple Bridge','Woodblock print','A Japanese shin-hanga woodblock print of my pet on a wooden garden sill. Vermilion maples, an arched bridge above an indigo pond, fine carved lines and washi grain.'],
 pair:['Sunday Nap','Patterned interior','Paint the pets in my reference asleep on a vermilion quilt with a dark teal floral background. Keep the exact number of pets in the photo. Use bold flattened French modernist shapes, decorative brushwork and soft charcoal outlines.'],
 hearth:['Candlelight','Winter interior','A late 18th-century country house oil painting. Show my pet resting on a crimson velvet settee under candlelight. A single brass candlestick, books and a small cluster of winter greenery sit behind the animal. Use warm gold, umber and deep garnet.'],
 window:['The Window Seat','Romantic pastoral','A 19th-century Dutch Romantic oil portrait. My pet sits at a carved wooden window, near roses, a butterfly and pale blue damask. Soft afternoon sunlight catches individual hairs. A river winds through a distant valley.'],
 velvet:['Velvet Hour','Baroque study','An intimate study in the manner of a Baroque animal painter. A dark oxblood curtain recedes behind a close-up three-quarter portrait. Chiaroscuro, a shaft of amber light, luminous eyes, tiny individual hairs around the muzzle.'],
 garden:['Hibiscus Court','Botanical gouache','A sunlit botanical gouache on ivory paper, with celadon palms, delicate scarlet hibiscus and a distant Malaysian courtyard. Rich layered, precise brushwork.'],
 lantern:['Lantern River','Impressionist nocturne','A night scene in Melaka. Cobalt and ultramarine oil impasto, glowing paper lantern, gold reflections in the dark river, tiny shophouse windows and a slender moon, warm rim light on fur.']
}
// Keep retired image keys readable on existing receipts.
export const galleryKeys=['noir','dune','silk','palm','orchid','hearth','spring','moor','ink','river','pair','window']
export const catalogue={
 noir:['Sable','Cat','A black cat follows a tiny moth in a shaft of amber light.','Classics'],
 dune:['Scout','Dog','The sea breeze catches every loose strand of a terrier’s coat.','On paper'],
 silk:['Lin','Cat','A blue-eyed Siamese turns against gold leaf and white lilies.','On paper'],
 palm:['Sunny','Dog','A cinnamon dog with one folded ear among the hibiscus.','Malaysia'],
 orchid:['Peaches','Cat','A calico kitten settles into a cloud of blue silk and roses.','Classics'],
 hearth:['Kiko','Dog','A tricolor dog rests beside the last candle of the evening.','Classics'],
 spring:['Socks','Cat','A tuxedo cat watches the water below the red maples.','On paper'],
 moor:['Bram','Dog','The last light on the hills catches a pointer’s profile.','Classics'],
 ink:['Otis','Dog','A senior dog’s silver muzzle emerges from a wash of ink.','On paper'],
 river:['Pearl','Cat','A white cat looks out over the lights of the Melaka River.','Malaysia'],
 pair:['Pip & Bean','Both','A little dog and a tabby kitten share the warmest part of the quilt.','Together'],
 window:['Miso','Cat','A ginger tabby keeps watch by an open window.','Classics']
}
export const seeds=[
 {id:'kiko',name:'Kiko',pic:0,fields:[1,36,1,2,2],note:'He saves his liveliest tail wag for the person carrying breakfast.',used:3},
 {id:'miso',name:'Miso',pic:1,fields:[2,20,2,2,1],note:'An expert at finding the warmest patch of afternoon sun.',used:2},
 {id:'pip',name:'Pip',pic:2,fields:[1,7,2,1,1],note:'She has a soft spot for squeaky toys and long naps.',used:0},
 {id:'fig',name:'Fig',pic:3,fields:[2,3,1,1,2],note:'He likes to follow the foster family from room to room.',used:4},
 {id:'dot',name:'Dot',pic:4,fields:[2,5,2,1,1],note:'She greets visitors with a chirp from the window seat.',used:1},
 {id:'butter',name:'Butter',pic:5,fields:[1,108,1,3,1],note:'A gentle old friend who likes a slow walk before tea.',used:2},
 {id:'pepper',name:'Pepper',pic:6,fields:[1,24,2,2,1],note:'She knows where every tennis ball in the garden is buried.',used:0},
 {id:'smoke',name:'Smoke',pic:7,fields:[2,40,1,2,3],note:'He tests every laundry basket for sleeping potential.',used:3}
]
export function valid(a){
 return Array.isArray(a)&&a.length===5&&a.every((n,i)=>Number.isInteger(n)&&n>=(i===1?0:1)&&n<=[2,360,2,4,3][i])
}
export function predict(model,a){
 if(!valid(a)) throw Error('Unsupported profile')
 const [type,age,sex,size,fur]=a
 const band=model.bounds.filter(edge=>age>edge).length
 const i=((((type-1)*14+band)*2+sex-1)*4+size-1)*3+fur-1
 const b=atob(model.p16)
 if(b.length!==1344||model.version!=='edge-1')throw Error('Missing model')
 return (b.charCodeAt(2*i)+256*b.charCodeAt(2*i+1))/65535
}
export function promptFor(key){
 return collection[key][2]+' Use my attached pet photo as the identity reference. Preserve the number of animals in the photo and their exact muzzle, eyes, markings, coat and ears, in a natural pose. No clothes, crowns, letters or frame. One vertical 4:5 image, largest available resolution. Keep the whole head and ears comfortably inside the painting.'
}
export const sen=n=>({gross:n*500,fees:100+n*15,net:n*485-100})

export const duplicatePhoto=(pets,pic,except=null)=>pets.some(p=>!p.archived&&!p.closed&&p.id!==except&&p.pic===pic)
export const photoChoices=species=>[...Object.keys(published).map(Number).filter(i=>published[i].species===species).reverse(),...(species===1?[8,9,10,11]:[12,13,14,15])]
export function defaultPhoto(species,pets){
 const ids=photoChoices(species)
 return ids.find(id=>!duplicatePhoto(pets,id))??ids[0]
}

// Additional pre-approved pairs are published from the private operator workspace.
export const published = {}
export const pairedArt={0:'hearth',1:'window',8:'dune',12:'noir',15:'silk'}
export const pairedURL=i=>published[i]?.portrait||(pairedArt[i]?'/assets/'+pairedArt[i]+'.webp':null)
