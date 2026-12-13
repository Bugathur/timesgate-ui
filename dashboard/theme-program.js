// Compile a small, bounded drawing language. No property access, dynamic calls,
// user functions or arbitrary JS execution. Same evaluator in both renderers.
const math = {sin:Math.sin,cos:Math.cos,round:Math.round,min:Math.min,max:Math.max,abs:Math.abs,floor:Math.floor};
const operators = {
  '+':(x,y)=>Number(x)+Number(y), '-':(x,y)=>x-y, '*':(x,y)=>x*y,
  '/':(x,y)=>x/y, '%':(x,y)=>x%y, '<':(x,y)=>x<y, '>':(x,y)=>x>y,
  '===':(x,y)=>x===y, '!==':(x,y)=>x!==y
};
const arity = {rect:5,oval:5,dot:4,translate:2,poly:0,path:0,tx:6};
function compile(tree) {
  let cost=0, shapes=0;
  const names = new Set('w r color q level sleep W K B C D E F gold red blue grey mint t pressure id'.split(' '));
  function requireValid(ok,node) {
    if (!ok) throw Error('Unsupported drawing expression at '+(node?.start ?? '?'));
  }
  function build(n,scope,weight,depth=0) {
    requireValid(n && depth<48 && (cost+=weight)<=12000,n);
    const sub=x=>build(x,scope,weight,depth+1);
    const args=()=>n.arguments.map(sub);
    switch(n.type) {
      case 'Literal':
        requireValid(n.value===null || Number.isFinite(n.value) || typeof n.value==='boolean' ||
          (typeof n.value==='string' && n.value.length<=32),n);
        return ()=>n.value;
      case 'Identifier':
        requireValid(scope.has(n.name),n);
        return env=>env[n.name];
      case 'UnaryExpression': {
        requireValid(['-','!'].includes(n.operator),n);
        const f=sub(n.argument);
        return n.operator==='-' ? env=>-f(env) : env=>!f(env);
      }
      case 'BinaryExpression': {
        requireValid(Object.hasOwn(operators,n.operator),n);
        const op=operators[n.operator], a=sub(n.left), b=sub(n.right);
        return env=>op(a(env),b(env));
      }
      case 'ConditionalExpression': case 'IfStatement': {
        const test=sub(n.test), yes=sub(n.consequent), no=n.alternate?sub(n.alternate):()=>{};
        return env=>test(env)?yes(env):no(env);
      }
      case 'Program': case 'BlockStatement': {
        scope=new Set(scope);
        const steps=n.body.map(sub);
        return env=>{ for(const step of steps) step(env); };
      }
      case 'VariableDeclaration': {
        requireValid(n.kind==='const',n);
        const steps=n.declarations.map(d=>{
          requireValid(d.id.type==='Identifier' && !['data','draw'].includes(d.id.name) && !scope.has(d.id.name),d);
          const f=sub(d.init);
          scope.add(d.id.name);
          return env=>{env[d.id.name]=f(env);};
        });
        return env=>{ for(const step of steps) step(env); };
      }
      case 'ExpressionStatement': return sub(n.expression);
      case 'CallExpression': {
        requireValid(n.callee.type==='Identifier',n);
        const key=n.callee.name;
        if(key==='times') {
          const [count,fn]=n.arguments, size=count?.value, param=fn?.params?.[0];
          requireValid(n.arguments.length===2 && Number.isInteger(size) && size>0 && size<=64 &&
            fn.type==='ArrowFunctionExpression' && fn.params.length===1 && param.type==='Identifier' && !['data','draw'].includes(param.name) && !scope.has(param.name),n);
          const run=build(fn.body,new Set(scope).add(param.name),weight*size,depth+1);
          return env=>{ for(let i=0;i<size;i++) { env[param.name]=i; run(env); } };
        }
        const inputs=args(), len=inputs.length;
        if(key==='sample') {
          requireValid(len>0 && len<=5,n);
          return env=>{
            let value=env.data;
            for(const input of inputs) {
              const field=input(env);
              if(value==null || !Object.hasOwn(value,field)) return null;
              value=value[field];
            }
            if(typeof value==='string') return value.slice(0,96);
            return typeof value==='number' || typeof value==='boolean'?value:null;
          };
        }
        if(Object.hasOwn(math,key)) return env=>math[key](...inputs.map(f=>f(env)));
        requireValid(Object.hasOwn(arity,key) && (shapes+=weight)<=256 &&
          (arity[key] ? len===arity[key] : len>=6 && len<=42 && len%2===(key==='poly'?1:0)),n);
        return env=>{
          const values=inputs.map(f=>f(env));
          const color=key==='translate'?-1:key==='poly'||key==='path'?0:key==='tx'?4:len-1;
          for(let i=0;i<len;i++) {
            if(i===color) requireValid(/^#(?:[\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/i.test(values[i]),n);
            else if(key!=='tx'||i) requireValid(Number.isFinite(values[i]) && Math.abs(values[i])<=2048,n);
          }
          if(key==='tx') requireValid(values[3]>0 && values[3]<=64,n);
          env.draw[key](...values);
        };
      }
      default: requireValid(false,n);
    }
  }
  const run=build(tree,names,1);
  requireValid(shapes>0,tree);
  return run;
}
module.exports={compile};
