import { AfterViewInit, Component, ElementRef, OnDestroy, ViewChild, inject } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { PLATFORM_ID } from '@angular/core';
import { Router } from '@angular/router';
import { AtlasInteractifService } from '../../app/services/atlas-interactif.service';
@Component({
  selector:'app-carte-interactive',
  standalone:true, imports:[CommonModule],
  template: `<iframe #atlas class="atlas-frame" title="Carte interactive du JDR" src="assets/atlas/index.html" allow="fullscreen"></iframe>`,
  styles:[`:host{display:block;width:100%;height:100%;min-height:75vh}.atlas-frame{display:block;width:100%;height:calc(100dvh - 76px);min-height:480px;border:0;background:#172324}`]
})
export class CarteInteractiveComponent implements AfterViewInit, OnDestroy {
  @ViewChild('atlas') frame!:ElementRef<HTMLIFrameElement>;
  private platform=inject(PLATFORM_ID);
  private atlas=inject(AtlasInteractifService);
  private router=inject(Router);
  private unsubscribe?:()=>void;
  private latest:any;
  private unsubscribeGame?:()=>void;
  private loaded=false;
  private writer= '';
  ngAfterViewInit(){
    if(!isPlatformBrowser(this.platform))return;
    this.writer=crypto.randomUUID();
    window.addEventListener('message',this.message);
    this.unsubscribeGame=this.atlas.listenGame(()=>{if(this.loaded)this.send({event:'game'})});
    this.unsubscribe=this.atlas.listen(v=>{
      this.latest=v;
      if(this.loaded)this.send({event:'state',value:v});
    },e=>{this.send({event:'error',error:this.error(e)})});
  }
  ngOnDestroy(){
    if(isPlatformBrowser(this.platform))window.removeEventListener('message',this.message);
    this.unsubscribe?.();this.unsubscribeGame?.();
  }
  private error(e:unknown){return e instanceof Error?e.message:String(e)}
  private send(value:any){
    this.frame?.nativeElement.contentWindow?.postMessage({atlasBridge:true,...value},location.origin);
  }
  private message=async(e:MessageEvent)=>{
    if(e.origin!==location.origin||e.source!==this.frame?.nativeElement.contentWindow||!e.data?.atlasRequest)return;
    const {id,method,args=[]}=e.data;
    let value:any;
    try{
      switch(method){
        case 'ready':this.loaded=true;value=this.latest||null;break;
        case 'save':value=await this.atlas.save(args[0],args[1],this.writer,args[2]);if(!this.latest||this.latest.cached||this.latest.revision<value.revision)this.latest=value;break;
        case 'image':value=await this.atlas.image(args[0]);break;
        case 'participants':value=await this.atlas.participants();break;
        case 'city':value=await this.atlas.cityInfo(args[0]);break;
        case 'shop':await this.router.navigate(['/in-game/shop'],{queryParams:{ville:args[0],region:args[1]||null}});value=true;break;
        case 'gestion':await this.router.navigate(['/gestion']);value=true;break;
        case 'published':value=await this.atlas.published(args[0]);break;
        case 'cleanup':await this.atlas.cleanup(args[0]);value=true;break;
        default:throw Error('Commande inconnue.');
      }
      this.send({id,value});
    }catch(err){this.send({id,error:this.error(err)})}
  }
}
