/** Hand-back outline guide + terracotta L crop brackets for the live camera screen (mockup 04). */
export function HandGuide() {
  return (
    <div className="dhw-cam-frame" aria-hidden="true">
      <svg className="dhw-cam-hand" viewBox="0 0 240 300" fill="none">
        <path
          d="M78 300
             C76 276 66 252 58 230
             C52 214 50 202 50 192
             C46 168 46 140 51 126
             C54 112 70 112 73 126
             C78 142 76 162 77 174
             Q78 182 82 174
             C80 150 80 118 85 96
             C88 78 105 78 108 96
             C110 118 109 142 110 154
             Q111 162 115 154
             C112 122 112 92 116 74
             C119 54 137 54 140 74
             C142 96 140 126 142 154
             Q143 162 147 154
             C145 126 146 102 150 92
             C153 74 169 74 171 92
             C174 110 171 148 169 178
             C169 190 171 200 175 206
             C188 198 202 182 210 166
             C218 150 235 156 227 174
             C216 196 200 220 186 238
             C176 252 168 274 162 300"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinejoin="round"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      <span className="dhw-corner tl" />
      <span className="dhw-corner tr" />
      <span className="dhw-corner br" />
      <span className="dhw-corner bl" />
    </div>
  );
}
