import {test} from 'node:test';
import assert from 'node:assert/strict';
import {renderPortrait,styles} from './portrait.mjs';
const sample=new Blob(['test bytes only'],{type:'image/png'});
test("all studio requests use one reference and a fixed master size",async()=>{
  for (const style of Object.keys(styles)) {
    const fake={async run(model,{multipart}) {
      assert.equal(model,'@cf/black-forest-labs/flux-2-klein-4b');
      const fields=await new Response(multipart.body,{headers:{'Content-Type':multipart.contentType}}).formData();
      assert.equal(await fields.get('input_image_0').text(),'test bytes only');
      assert.equal(fields.get('width'),'1536');
      assert.equal(fields.get('height'),'1920');
      assert.equal(fields.get('seed'),'42');
      assert.ok(fields.get('prompt').includes(styles[style]));
      return 'stub';
    }};
    assert.equal(await renderPortrait(fake,sample,style,42),'stub');
  }
});
test("reject unsupported input before inference",async()=>{
  await assert.rejects(renderPortrait({},sample,'__proto__',42),RangeError);
  await assert.rejects(renderPortrait({},sample,'velvet',-1),RangeError);
  await assert.rejects(renderPortrait({},new Blob([]),'velvet',42),TypeError);
  await assert.rejects(renderPortrait({},new Blob(['svg'],{type:'image/svg+xml'}),'velvet',42),TypeError);
});
