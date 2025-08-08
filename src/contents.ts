import { MyDisplay } from "../core/myDisplay";
import { Val } from "../libs/val";
import { Tween } from "../core/tween";

// -----------------------------------------
//
// -----------------------------------------
export class Contents extends MyDisplay {

  private _video!: HTMLVideoElement
  private _canvas!: HTMLCanvasElement
  private _ctx!: CanvasRenderingContext2D
  private _threshold: Val = new Val(128) // 2値化の閾値
  private _detaSize: number = 50
  private _comments: Comment[] = []

  constructor(opt:any) {
    super(opt)

    this._init();
  }

  private async _init(): Promise<void> {
    
    for(let i = 0; i < this._detaSize; i++) {
      const comment = document.createComment('')
      this._comments.push(comment)
      document.body.appendChild(comment)
    }

    // webカメラから画像を取得
    this._video = document.createElement('video')
    const stream = await navigator.mediaDevices.getUserMedia({ video: true })
    this._video.srcObject = stream
    this._video.play()

    // Canvas要素を作成
    this._canvas = document.createElement('canvas')
    this._canvas.width = this._detaSize
    this._canvas.height = this._detaSize
    this._ctx = this._canvas.getContext('2d')!
    Tween.set(this._canvas, {
      scale: 3
    })

    // this.getEl().appendChild(this._video)
    this.getEl().appendChild(this._canvas)
  }

  protected _update(): void {
    super._update();

    // videoから画像をキャプチャして2値化
    if (this._video.videoWidth > 0 && this._video.videoHeight > 0) {
      // Canvasを水平反転して鏡のようにする
      this._ctx.save()
      this._ctx.scale(-1, 1)
      this._ctx.translate(-this._detaSize, 0)
      
      // videoの画像を50x50pxにリサイズしてCanvasに描画
      this._ctx.drawImage(this._video, 0, 0, this._detaSize, this._detaSize)
      
      this._ctx.restore()

      // 画像データを取得
      const imageData = this._ctx.getImageData(0, 0, this._canvas.width, this._canvas.height)
      const data = imageData.data

      const lines: Array<Array<string>> = []

      // 2値化処理
      for (let i = 0; i < data.length; i += 4) {
        // グレースケールに変換
        const gray = data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114
        
        // 2値化
        const binary = gray > this._threshold.val ? 255 : 0
        
        data[i] = binary     // R
        data[i + 1] = binary // G
        data[i + 2] = binary // B
        // data[i + 3] = 255   // A (透明度は変更しない)

        const ix = Math.floor(i / 4 / this._detaSize)
        const iy = i % (4 * this._detaSize)

        if(!lines[ix]) {
          lines[ix] = []
        }
        lines[ix][iy] = binary == 0 ? '00' : '__'
      }

      // linesをコメントに反映
      this._comments.forEach((comment, index) => {
        comment.textContent = lines[index].join('')
      })

      // 処理した画像データをCanvasに戻す
      this._ctx.putImageData(imageData, 0, 0)
    }
  }

  protected _resize(): void {
    super._resize();
  }
}